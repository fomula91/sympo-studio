import { notFound } from 'next/navigation';
import { getDb, PUBLIC_STATUSES } from '@/lib/db';
import { ParticipantPage } from '@fe/pages/participant';

// 클라이언트 조회 뒤의 notFound()는 이미 전송한 HTTP 200을 되돌리지 못한다.
// 응답을 보내기 전에 공개 여부만 확인하고, 본문 조회·오프라인 복원은 기존 화면에 맡긴다.
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!slug || slug.length > 200) notFound();
  const db = await getDb();
  const event = await db.prepare('SELECT status FROM events WHERE slug = ?').bind(slug).first<{ status: string }>();
  if (!event || !PUBLIC_STATUSES.has(event.status)) notFound();
  return <ParticipantPage />;
}
