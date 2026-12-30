import { runDailyFirecrawlSync } from '../src/server/dailySyncService.ts';
import { verifyCronAuthorization } from '../src/server/apiSecurity.ts';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const isCron = url.searchParams.get('cron') === '1';
    const isRefresh = url.searchParams.get('refresh') === '1';
    const force = isCron || isRefresh;

    if (force) {
      const auth = verifyCronAuthorization(
        request.headers.get('authorization'),
        process.env.CRON_SECRET
      );
      if (!auth.ok) {
        return Response.json(
          { ok: false, error: auth.error },
          { status: auth.status, headers: { 'Cache-Control': 'no-store' } }
        );
      }
    }

    const snapshot = await runDailyFirecrawlSync({
      force,
      bypassCooldown: isCron,
      maxSpots: isCron ? 12 : 6
    });
    return Response.json(
      { ok: true, ...snapshot },
      {
        status: 200,
        headers: {
          'Cache-Control': force
            ? 'no-store'
            : 'public, s-maxage=3600, stale-while-revalidate=86400'
        }
      }
    );
  } catch (err) {
    console.error('[api/daily-sync] Unexpected error:', err);
    return Response.json(
      { ok: false, error: 'Failed to load daily price & macro sync.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = verifyCronAuthorization(
      request.headers.get('authorization'),
      process.env.CRON_SECRET
    );
    if (!auth.ok) {
      return Response.json(
        { ok: false, error: auth.error },
        { status: auth.status, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      force?: boolean;
      placeIds?: string[];
    };
    const placeIds = Array.isArray(body.placeIds)
      ? body.placeIds.filter((x): x is string => typeof x === 'string').slice(0, 10)
      : undefined;
    const snapshot = await runDailyFirecrawlSync({
      force: body.force !== false,
      bypassCooldown: true,
      placeIds
    });
    return Response.json(
      { ok: true, ...snapshot },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[api/daily-sync] POST error:', err);
    return Response.json(
      { ok: false, error: 'Failed to refresh daily price & macro sync.' },
      { status: 500 }
    );
  }
}
