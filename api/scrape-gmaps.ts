import { scrapeGmapsInput } from '../src/server/gmapsService.ts';
import { extractClientIp, scrapeGmapsRateLimiter } from '../src/server/apiSecurity.ts';

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request.headers);
    const rate = scrapeGmapsRateLimiter.check(clientIp);
    const rateHeaders: Record<string, string> = {
      'X-RateLimit-Limit': String(rate.limit),
      'X-RateLimit-Remaining': String(rate.remaining)
    };
    if (!rate.allowed) {
      return Response.json(
        { ok: false, error: 'Too many lookup requests. Please try again shortly.' },
        {
          status: 429,
          headers: {
            ...rateHeaders,
            'Retry-After': String(rate.retryAfterSec),
            'Cache-Control': 'no-store'
          }
        }
      );
    }

    const body = (await request.json().catch(() => ({}))) as { input?: unknown };
    const result = await scrapeGmapsInput(body?.input);
    return Response.json(result.body, { status: result.status, headers: rateHeaders });
  } catch (err) {
    console.error('[api/scrape-gmaps] Unexpected error:', err);
    return Response.json(
      { ok: false, error: 'Failed to process Google Maps lookup.' },
      { status: 500 }
    );
  }
}