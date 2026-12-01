/**
 * Import script for RealLocal Hoàn Kiếm places
 * Usage:
 *   export FIREBASE_SERVICE_ACCOUNT_PATH="/path/to/service-account.json"
 *   node scripts/import-places.mjs
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const placesFilePath = resolve(__dirname, '../data/places.json');

  if (!existsSync(placesFilePath)) {
    console.error(`❌ places.json not found at: ${placesFilePath}`);
    process.exit(1);
  }

  const rawData = readFileSync(placesFilePath, 'utf-8');
  let places = [];
  try {
    places = JSON.parse(rawData);
  } catch (err) {
    console.error(`❌ Failed to parse data/places.json as JSON:`, err.message);
    process.exit(1);
  }

  if (!Array.isArray(places) || places.length === 0) {
    console.log(`ℹ️ data/places.json is empty or contains no records. Nothing to import.`);
    return;
  }

  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS;

  if (!serviceAccountPath) {
    console.warn(`⚠️ Warning: No FIREBASE_SERVICE_ACCOUNT_PATH or GOOGLE_APPLICATION_CREDENTIALS provided.`);
    console.warn(`To run this against a production Firestore instance, export FIREBASE_SERVICE_ACCOUNT_PATH="path/to/key.json"`);
    console.log(`Dry-run validated ${places.length} places from data/places.json:`);
    places.forEach((p, idx) => {
      console.log(`  [${idx + 1}] ID: ${p.id || 'auto'}, Name: ${p.name}, Dish: ${p.dish || p.featuredDish}`);
    });
    return;
  }

  let admin;
  try {
    admin = await import('firebase-admin');
  } catch {
    console.error(`❌ firebase-admin is not installed. Run 'npm install firebase-admin' in your environment to execute this script.`);
    process.exit(1);
  }

  const serviceAccount = JSON.parse(readFileSync(resolve(serviceAccountPath), 'utf-8'));

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }

  const db = admin.firestore();
  console.log(`🚀 Starting import of ${places.length} places into Firestore...`);

  let count = 0;
  for (const place of places) {
    const docId = place.id || db.collection('places').doc().id;
    const docRef = db.collection('places').doc(docId);

    const payload = {
      name: place.name || '',
      dish: place.dish || place.featuredDish || '',
      address: place.address || '',
      lat: typeof place.lat === 'number' ? place.lat : place.geoCoordinates?.lat || 21.0285,
      lng: typeof place.lng === 'number' ? place.lng : place.geoCoordinates?.lng || 105.8542,
      cuisine: Array.isArray(place.cuisine) ? place.cuisine : place.cuisines || [],
      mealTypes: Array.isArray(place.mealTypes) ? place.mealTypes : place.meals || [],
      dietary: Array.isArray(place.dietary) ? place.dietary : [],
      photoUrl: place.photoUrl || place.imageUrl || '',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await docRef.set(payload, { merge: true });
    count++;
    console.log(`  ✓ Imported place [${count}/${places.length}]: ${place.name} (${docId})`);
  }

  console.log(`🎉 Successfully imported ${count} places into Firestore! Existing reviews were preserved.`);
}

main().catch((err) => {
  console.error('Fatal error during import:', err);
  process.exit(1);
});
