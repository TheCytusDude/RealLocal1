/**
 * Daily real-time Price & Macro sync CLI powered by Firecrawl v1 API.
 *
 * Usage:
 *   FIRECRAWL_API_KEY=fc-... npx tsx scripts/daily_firecrawl_sync.ts
 *   npx tsx scripts/daily_firecrawl_sync.ts --max 10
 */
import fs from 'node:fs';
import path from 'node:path';
import { runDailyFirecrawlSync } from '../src/server/dailySyncService.ts';

async function main() {
  const args = process.argv.slice(2);
  let maxSpots = 15;
  const maxIdx = args.indexOf('--max');
  if (maxIdx !== -1 && args[maxIdx + 1]) {
    const parsed = Number(args[maxIdx + 1]);
    if (Number.isInteger(parsed) && parsed > 0) maxSpots = parsed;
  }

  const snapshot = await runDailyFirecrawlSync({ force: true, bypassCooldown: true, maxSpots });
  console.log(
    JSON.stringify(
      {
        date: snapshot.date,
        engine: snapshot.engine,
        firecrawlConfigured: snapshot.firecrawlConfigured,
        updatedCount: snapshot.updatedCount,
        totalPlaces: snapshot.totalPlaces
      },
      null,
      2
    )
  );

  // When Firecrawl yields verified price/macro overrides, merge them into scrapedOwnedPlaces.json
  if (snapshot.engine === 'firecrawl' && snapshot.updatedCount > 0) {
    const dataPath = path.join(process.cwd(), 'src', 'data', 'scrapedOwnedPlaces.json');
    const places = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as Array<Record<string, unknown>>;
    let patched = 0;
    for (const place of places) {
      const id = String(place.id || '');
      const ov = snapshot.overrides[id];
      if (!ov) continue;
      if (ov.priceRange) place.priceRange = ov.priceRange;
      if (ov.priceLevel) place.priceLevel = ov.priceLevel;
      if (ov.simpleMacros) place.simpleMacros = ov.simpleMacros;
      place.scrapedAt = ov.updatedAt;
      patched += 1;
    }
    if (patched > 0) {
      fs.writeFileSync(dataPath, JSON.stringify(places, null, 2) + '\n', 'utf8');
      console.log(`Updated ${patched} spots in src/data/scrapedOwnedPlaces.json`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
