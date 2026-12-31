#!/usr/bin/env node
/**
 * Exports RealLocal Hoàn Kiếm dataset to Delta/Databricks-ingest-ready NDJSON (.jsonl).
 * Checks Databricks env vars by presence only (never prints secret values).
 */
import fs from 'node:fs';
import path from 'node:path';

const HOAN_KIEM_BOUNDS = {
  minLat: 21.02,
  maxLat: 21.042,
  minLng: 105.84,
  maxLng: 105.862
};

function getHanoiDateKey(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short'
  }).format(now);
}

const dateKey = getHanoiDateKey();
const inputPath = path.resolve(process.cwd(), 'src/data/scrapedOwnedPlaces.json');
const outDir = path.resolve(process.cwd(), 'reports/daily-security-sync');
const outPath = path.join(outDir, `places-lakehouse-${dateKey}.jsonl`);

const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
if (!Array.isArray(raw)) {
  throw new Error('scrapedOwnedPlaces.json must be a JSON array');
}

const rows = [];
const validationErrors = [];

for (const p of raw) {
  const lat = Number(p.lat);
  const lng = Number(p.lng);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < HOAN_KIEM_BOUNDS.minLat ||
    lat > HOAN_KIEM_BOUNDS.maxLat ||
    lng < HOAN_KIEM_BOUNDS.minLng ||
    lng > HOAN_KIEM_BOUNDS.maxLng
  ) {
    validationErrors.push(`${p.id}: coordinates out of Hoàn Kiếm bounds (${lat}, ${lng})`);
  }
  if (!p.description || !p.descriptionVn) {
    validationErrors.push(`${p.id}: missing bilingual description/descriptionVn`);
  }
  rows.push({
    synced_date: dateKey,
    place_id: p.id,
    pin_number: p.pinNumber ?? null,
    zone: p.zone ?? '',
    name: p.ownedName || p.scrapedName || '',
    featured_dish: p.featuredDish ?? '',
    address: p.address ?? '',
    price_range: p.priceRange ?? null,
    price_level: p.priceLevel ?? null,
    open_hours: p.openHours ?? null,
    lat,
    lng,
    rating: p.rating ?? null,
    review_count: p.reviewCount ?? null,
    calories: p.simpleMacros?.calories ?? null,
    protein_g: p.simpleMacros?.protein ?? null,
    carbs_g: p.simpleMacros?.carbs ?? null,
    fat_g: p.simpleMacros?.fat ?? null,
    description_en: p.description ?? '',
    description_vn: p.descriptionVn ?? '',
    google_maps_url: p.googleMapsUrl ?? null,
    scraped_at: p.scrapedAt ?? null,
    scraper_engine: p.scraperEngine ?? null
  });
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');

const hasHost = Boolean((process.env.DATABRICKS_HOST || '').trim());
const hasToken = Boolean((process.env.DATABRICKS_TOKEN || '').trim());
const hasOauth =
  Boolean((process.env.DATABRICKS_CLIENT_ID || '').trim()) &&
  Boolean((process.env.DATABRICKS_CLIENT_SECRET || '').trim());
const databricksConfigured = hasHost && (hasToken || hasOauth);

console.log(
  JSON.stringify(
    {
      ok: validationErrors.length === 0,
      date: dateKey,
      exportedRows: rows.length,
      outputPath: outPath,
      validationErrors,
      databricksConfigured,
      authMode: hasOauth ? 'oauth-m2m' : hasToken ? 'pat' : 'unconfigured'
    },
    null,
    2
  )
);

if (validationErrors.length > 0) {
  process.exitCode = 1;
}
