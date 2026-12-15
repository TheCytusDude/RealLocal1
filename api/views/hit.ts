import { recordViewHit } from '../../src/server/viewsStore.ts';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      placeId?: unknown;
      baseViews?: unknown;
    };
    return Response.json(recordViewHit(body?.placeId, body?.baseViews));
  } catch (err) {
    console.error('[api/views/hit] Unexpected error:', err);
    return Response.json({ error: 'Failed to record view hit.' }, { status: 500 });
  }
}