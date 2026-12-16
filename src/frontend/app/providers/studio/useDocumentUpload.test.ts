import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventItem, StudioDocument } from '@fe/entities/event';
import type { StudioState } from './types';
import { useDocumentUpload as createDocumentController } from './useDocumentUpload';

const requests = vi.hoisted(() => ({ put: vi.fn(), upload: vi.fn() }));
vi.mock('@fe/entities/event', async original => ({
  ...await original<typeof import('@fe/entities/event')>(),
  putStudioEventDocuments: requests.put, uploadStudioDocument: requests.upload,
}));
// 저장 컨트롤러의 요청/상태를 검증한다. 실제 React 마운트 검증은 브라우저에서 한다.
vi.mock('react', () => ({ useRef: (value: unknown) => ({ current: value }), useCallback: (fn: unknown) => fn, useEffect: () => {} }));

const doc = (id: number): StudioDocument => ({ id, sessionId: 7, displayName: `자료 ${id}`, tag: '기존 태그', status: 'ready', hasFile: true, contentType: 'application/pdf', sizeBytes: 2048, pageCount: 2, uploadedAt: '2026-12-15' });
function setup(server = true) {
  let state = { events: [{ id: 1, documents: [doc(10), doc(11)] } as EventItem] } as StudioState;
  const setS = (update: React.SetStateAction<StudioState>) => { state = typeof update === 'function' ? update(state) : update; };
  const controller = createDocumentController({ s: state, setS, effectiveId: 1, serverIds: new Set(server ? [1] : []) });
  return { controller, docs: () => state.events[0].documents };
}
beforeEach(() => vi.resetAllMocks());

describe('자료 메타 편집과 전체 목록 PUT', () => {
  it('이름/태그만 바꾸고 다른 자료와 세션 연결을 보존한다', async () => {
    const { controller, docs } = setup();
    requests.put.mockResolvedValue([{ ...doc(10), displayName: '변경된 이름', tag: null }, doc(11)]);
    await controller.updateDocumentMetadata(10, { displayName: ' 변경된 이름 ', tag: '  ' });
    expect(requests.put).toHaveBeenCalledWith(1, [
      { id: 10, sessionId: 7, displayName: '변경된 이름', tag: null },
      { id: 11, sessionId: 7, displayName: '자료 11', tag: '기존 태그' },
    ]);
    expect(docs()[0]).toMatchObject({ hasFile: true, sizeBytes: 2048, pageCount: 2, status: 'ready' });
    expect(docs()[1]).toEqual(doc(11));
    expect(requests.upload).not.toHaveBeenCalled();
  });

  it('게스트는 서버 요청 없이 로컬 자료만 바꾼다', async () => {
    const { controller, docs } = setup(false);
    await controller.updateDocumentMetadata(10, { displayName: '게스트 자료', tag: '로컬' });
    expect(requests.put).not.toHaveBeenCalled();
    expect(docs()[0]).toMatchObject({ displayName: '게스트 자료', tag: '로컬', hasFile: true });
  });

  it('실패하면 기존 자료를 유지하며 잠금을 풀어 재시도할 수 있다', async () => {
    const { controller, docs } = setup();
    requests.put.mockRejectedValueOnce(new Error('서버 저장 거절')).mockResolvedValueOnce([{ ...doc(10), displayName: '재시도' }, doc(11)]);
    await expect(controller.updateDocumentMetadata(10, { displayName: '재시도', tag: null })).rejects.toThrow('서버 저장 거절');
    expect(docs()[0]).toEqual(doc(10));
    await controller.updateDocumentMetadata(10, { displayName: '재시도', tag: null });
    expect(docs()[0].displayName).toBe('재시도');
  });

  it('메타 저장 중 재편집·업로드·삭제가 같은 전체 목록을 덮지 못한다', async () => {
    const { controller } = setup();
    let finish!: (docs: StudioDocument[]) => void;
    requests.put.mockReturnValue(new Promise<StudioDocument[]>(resolve => { finish = resolve; }));
    const pending = controller.updateDocumentMetadata(10, { displayName: '저장 중', tag: null });
    await expect(controller.updateDocumentMetadata(11, { displayName: '겹친 수정', tag: null })).rejects.toThrow('다른 자료 작업');
    await expect(controller.removeDocument(11)).rejects.toThrow('다른 자료 작업');
    await expect(controller.addDocument(new File(['pdf'], 'test.pdf'))).rejects.toThrow('다른 자료 작업');
    expect(requests.put).toHaveBeenCalledTimes(1);
    finish([doc(10), doc(11)]);
    await pending;
  });

  it('같은 콜백으로 연이어 저장해도 직전 수정 내용을 보존한다', async () => {
    const { controller } = setup();
    requests.put.mockResolvedValueOnce([{ ...doc(10), displayName: '첫 자료 수정' }, doc(11)]).mockResolvedValueOnce([]);
    await controller.updateDocumentMetadata(10, { displayName: '첫 자료 수정', tag: '기존 태그' });
    await controller.updateDocumentMetadata(11, { displayName: '둘째 자료 수정', tag: null });
    expect(requests.put.mock.calls[1][1][0].displayName).toBe('첫 자료 수정');
  });

  it.each([
    [10, '', null], [10, '   ', null], [10, 'x'.repeat(161), null], [10, '자료', 'x'.repeat(41)], [999, '없는 자료', null],
  ])('잘못된 입력은 PUT 전에 거절한다: %s', async (id, displayName, tag) => {
    const { controller } = setup();
    await expect(controller.updateDocumentMetadata(id as number, { displayName: displayName as string, tag: tag as string | null })).rejects.toThrow();
    expect(requests.put).not.toHaveBeenCalled();
  });
});
