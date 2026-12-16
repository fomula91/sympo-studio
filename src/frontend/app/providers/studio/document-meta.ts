

import { DOCUMENT_NAME_MAX, DOCUMENT_TAG_MAX } from '@fe/entities/event';
import type { StudioDocument, DocumentMetadata } from "@fe/entities/event";

// addDocument·removeDocument가 PUT .../documents(전체 교체 계약)에 보내는 메타 행
// 하나를 만든다 — 추가·삭제·업로드 실패 시 되돌리기, 세 자리에서 같은 모양이 필요하다.
export function toDocumentMetaBody(d: StudioDocument) {
  return { id: d.id, sessionId: d.sessionId, displayName: d.displayName, tag: d.tag };
}

// 목록 전체 PUT에서 대상 외 자료·세션 연결·파일 정보를 잃지 않도록 한 행만 바꾼다.
export function replaceDocumentMetadata(docs: StudioDocument[], docId: number, metadata: DocumentMetadata) {
  const displayName = metadata.displayName.trim();
  const tag = metadata.tag?.trim() || null;
  if (!displayName) throw new Error('자료 이름을 입력해 주세요.');
  if (displayName.length > DOCUMENT_NAME_MAX) throw new Error(`자료 이름은 ${DOCUMENT_NAME_MAX}자 이하여야 합니다.`);
  if (tag && tag.length > DOCUMENT_TAG_MAX) throw new Error(`분류 태그는 ${DOCUMENT_TAG_MAX}자 이하여야 합니다.`);
  if (!docs.some(d => d.id === docId)) throw new Error('자료를 찾을 수 없습니다. 새로고침 후 다시 시도해 주세요.');
  return docs.map(d => d.id === docId ? { ...d, displayName, tag } : d);
}
