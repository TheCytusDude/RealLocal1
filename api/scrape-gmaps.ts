import { scrapeGmapsInput } from '../src/server/gmapsService.ts';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { input?: unknown };
    const result = await scrapeGmapsInput(body?.input);
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    console.error('[api/scrape-gmaps] Unexpected error:', err);
    return Response.json(
      { ok: false, error: 'Failed to process Google Maps lookup.' },
      { status: 500 }
    );
  }
}