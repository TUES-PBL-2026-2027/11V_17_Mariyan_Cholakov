import { CARD_TYPE } from '@/components/share-card/card-format';
import { renderCard } from '@/components/share-card/render-card';
import { readSharedGame } from '@/components/share/shared-game';

// Spots change, so the picture is kept only briefly.
const CACHE_CONTROL = 'public, max-age=300';
const NOT_FOUND_STATUS = 404;
const UNAVAILABLE_STATUS = 503;

/** The preview picture of a share link. */
export async function GET(_request: Request, { params }: RouteContext<'/g/[code]/card.jpg'>) {
  const shared = await readSharedGame((await params).code);
  if (shared.status === 'missing') return new Response(null, { status: NOT_FOUND_STATUS });
  if (shared.status === 'failed') {
    const headers = { 'Cache-Control': 'no-store' };
    return new Response(null, { status: UNAVAILABLE_STATUS, headers });
  }
  const headers = { 'Content-Type': CARD_TYPE, 'Cache-Control': CACHE_CONTROL };
  return new Response(await renderCard(shared.game, shared.state), { headers });
}
