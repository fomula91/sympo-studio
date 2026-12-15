import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ getDb: vi.fn(), first: vi.fn(), bind: vi.fn(), prepare: vi.fn() }));
vi.mock('@/lib/db', async () => ({
  getDb: mocks.getDb,
  PUBLIC_STATUSES: (await import('./status')).PUBLIC_STATUSES,
}));
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NEXT_HTTP_ERROR_FALLBACK;404'); } }));
vi.mock('@fe/pages/participant', () => ({ ParticipantPage: () => null }));

import Page from '../app/[slug]/page';
import { ParticipantPage } from '@fe/pages/participant';

// 브라우저 조회 전에 404를 판정해야 없는/비공개 주소가 HTTP 200으로 반환되지 않는다.
describe('participant page server visibility', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getDb.mockResolvedValue({ prepare: mocks.prepare });
    mocks.prepare.mockReturnValue({ bind: mocks.bind });
    mocks.bind.mockReturnValue({ first: mocks.first });
  });

  it.each([null, { status: '초안' }, { status: '보관' }])('없는 행사와 비공개 행사는 같은 404를 반환한다: %j', async event => {
    mocks.first.mockResolvedValue(event);
    await expect(Page({ params: Promise.resolve({ slug: 'private-event' }) })).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });

  it('공개 행사만 기존 참가자 화면으로 이어진다', async () => {
    mocks.first.mockResolvedValue({ status: '공개' });
    const page = await Page({ params: Promise.resolve({ slug: 'public-event' }) });
    expect(page.type).toBe(ParticipantPage);
    expect(mocks.bind).toHaveBeenCalledWith('public-event');
  });

  it.each(['', 'x'.repeat(201)])('유효하지 않은 주소는 DB 조회 없이 404다', async slug => {
    await expect(Page({ params: Promise.resolve({ slug }) })).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it('DB 장애를 없는 행사로 오인하지 않는다', async () => {
    mocks.first.mockRejectedValue(new Error('D1 unavailable'));
    await expect(Page({ params: Promise.resolve({ slug: 'public-event' }) })).rejects.toThrow('D1 unavailable');
  });
});
