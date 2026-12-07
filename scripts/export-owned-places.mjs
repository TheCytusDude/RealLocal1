#!/usr/bin/env node
/**
 * Exports all owned places from both `src/data/initialData.ts` (via regex/TS extraction)
 * and the live Firestore `places` collection into a JSON manifest for Scrapling to scrape.
 */
import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'firebase-applet-config.json');
const INITIAL_DATA_PATH = path.join(ROOT, 'src', 'data', 'initialData.ts');
const OUT_PATH = path.join(ROOT, 'data', 'owned_places_seed.json');

function extractCanonicalFromInitialData() {
  // Parse the 6 canonical spots in initialData.ts safely via regex per place-1..place-6 block
  const src = fs.readFileSync(INITIAL_DATA_PATH, 'utf8');
  const places = [];
  const blockRegex = /\{\s*id:\s*'(place-\d+)'[\s\S]*?priceLevel:\s*(\d)\s*\}/g;
  let match;
  while ((match = blockRegex.exec(src)) !== null) {
    const block = match[0];
    const id = match[1];
    const getStr = (key) => {
      const m = block.match(new RegExp(`${key}:\\s*(?:\\n\\s*)?'([^']+)'`));
      return m ? m[1] : '';
    };
    const getNum = (key) => {
      const m = block.match(new RegExp(`${key}:\\s*([\\d.]+)`));
      return m ? Number(m[1]) : null;
    };
    const latM = block.match(/geoCoordinates:\s*\{\s*lat:\s*([\d.]+),\s*lng:\s*([\d.]+)/);
    places.push({
      id,
      pinNumber: getNum('pinNumber') ?? Number(id.replace('place-', '')),
      name: getStr('name'),
      featuredDish: getStr('featuredDish'),
      address: getStr('address'),
      zone: getStr('zone') || 'Old Quarter',
      googleMapsUrl: getStr('googleMapsUrl'),
      lat: latM ? Number(latM[1]) : 21.0342,
      lng: latM ? Number(latM[2]) : 105.8505,
      rating: getNum('avgRating') ?? 4.5,
      reviewCount: getNum('reviewCount') ?? 1,
      source: 'initialData'
    });
  }
  return places;
}

async function fetchFirestorePlaces() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const app = initializeApp(cfg);
  const db = getFirestore(app, cfg.firestoreDatabaseId);
  const snap = await getDocs(collection(db, 'places'));
  return snap.docs.map((docSnap) => {
    const d = docSnap.data();
    return {
      id: docSnap.id,
      pinNumber: Number(d.pinNumber ?? 999),
      name: String(d.name || ''),
      featuredDish: String(d.featuredDish || ''),
      address: String(d.address || ''),
      zone: String(d.zone || 'Old Quarter'),
      googleMapsUrl: typeof d.googleMapsUrl === 'string' ? d.googleMapsUrl : '',
      lat: Number(d.coordinates?.lat ?? 21.0342),
      lng: Number(d.coordinates?.lng ?? 105.8505),
      rating: Number(d.avgRating ?? 4.5),
      reviewCount: Number(d.reviewCount ?? 1),
      isPlaceholder: Boolean(d.isPlaceholder),
      source: 'firestore'
    };
  });
}

const PINNED_PLACE_OVERRIDES = {
  'place-20': {
    id: 'place-20',
    pinNumber: 20,
    name: 'Bún Chả Que Tre Huyền Anh',
    featuredDish: 'Bún chả que tre',
    address: '33 P. Hàng Giầy, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    googleMapsUrl: 'https://maps.app.goo.gl/dQ6gegHubK73xekV8',
    lat: 21.035,
    lng: 105.8513,
    forceReplaceFromLink: true,
    isPlaceholder: false
  }
};

async function main() {
  const canonical = extractCanonicalFromInitialData();
  let firestore = [];
  try {
    firestore = await fetchFirestorePlaces();
  } catch (err) {
    console.warn('[export-owned-places] Firestore fetch warning:', err?.message || err);
  }

  const byId = new Map();
  for (const p of canonical) {
    if (p.name) byId.set(p.id, p);
  }
  for (const p of firestore) {
    if (p.isPlaceholder || !p.name.trim()) continue;
    const prev = byId.get(p.id);
    byId.set(p.id, prev ? { ...prev, ...p } : p);
  }
  for (const [id, override] of Object.entries(PINNED_PLACE_OVERRIDES)) {
    const prev = byId.get(id) || {};
    byId.set(id, { ...prev, ...override });
  }

  const merged = Array.from(byId.values()).sort((a, b) => a.pinNumber - b.pinNumber);
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  console.log(`Exported ${merged.length} owned filled places to ${OUT_PATH}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
