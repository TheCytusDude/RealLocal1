import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseGoogleMapsInput,
  latLngToTilePoint,
  buildCartoVoyagerTileUrl,
  buildEsriWorldStreetTileUrl,
  buildEsriWorldImageryTileUrl,
  buildCoordinateCacheKey,
  needsAutoCoordinateImage
} from './coordinateImage';

test('parseGoogleMapsInput extracts coordinates and place name from Google Maps place URL', () => {
  const url =
    'https://www.google.com/maps/place/Ph%E1%BB%9F+Th%C3%ACn/@21.0285,105.8520,17z/data=!3m1!4b1';
  const parsed = parseGoogleMapsInput(url);
  assert.ok(parsed);
  assert.equal(parsed.lat, 21.0285);
  assert.equal(parsed.lng, 105.852);
  assert.equal(parsed.extractedName, 'Phở Thìn');
  assert.equal(parsed.wasClamped, false);
});

test('parseGoogleMapsInput prioritizes exact pin !3d...!4d... over viewport @lat,lng', () => {
  const url =
    'https://www.google.com/maps/place/B%C3%A1nh+M%C3%AC/@21.0300,105.8500,15z/data=!4m6!3m5!1s0x1!8m2!3d21.0361!4d105.8486';
  const parsed = parseGoogleMapsInput(url);
  assert.ok(parsed);
  assert.equal(parsed.lat, 21.0361);
  assert.equal(parsed.lng, 105.8486);
});

test('parseGoogleMapsInput parses raw coordinate text and clamps out-of-bounds coordinates', () => {
  const inside = parseGoogleMapsInput('21.0336, 105.8465');
  assert.ok(inside);
  assert.equal(inside.lat, 21.0336);
  assert.equal(inside.lng, 105.8465);
  assert.equal(inside.wasClamped, false);

  const outside = parseGoogleMapsInput('https://maps.google.com/?q=21.1000,105.9000');
  assert.ok(outside);
  assert.equal(outside.wasClamped, true);
  assert.equal(outside.lat, 21.042);
  assert.equal(outside.lng, 105.862);
});

test('latLngToTilePoint produces expected Web Mercator tiles for Hoan Kiem', () => {
  const tile = latLngToTilePoint(21.0336, 105.8465, 17);
  assert.equal(tile.zoom, 17);
  assert.equal(tile.tileX, 104073);
  assert.equal(tile.tileY, 57699);
  assert.ok(tile.pixelXInTile >= 0 && tile.pixelXInTile < 256);
  assert.ok(tile.pixelYInTile >= 0 && tile.pixelYInTile < 256);

  assert.equal(
    buildCartoVoyagerTileUrl(tile.zoom, tile.tileX, tile.tileY),
    'https://basemaps.cartocdn.com/rastertiles/voyager/17/104073/57699.png'
  );
  assert.equal(
    buildEsriWorldStreetTileUrl(tile.zoom, tile.tileX, tile.tileY),
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/17/57699/104073'
  );
  assert.equal(
    buildEsriWorldImageryTileUrl(tile.zoom, tile.tileX, tile.tileY),
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/57699/104073'
  );
});

test('needsAutoCoordinateImage detects blank, default, and custom URLs accurately', () => {
  assert.equal(needsAutoCoordinateImage('', '/assets/default.jpg'), true);
  assert.equal(needsAutoCoordinateImage('/assets/default.jpg', '/assets/default.jpg'), true);
  assert.equal(
    needsAutoCoordinateImage('/assets/regenerated_image_1793059706528.jpg'),
    true
  );
  assert.equal(
    needsAutoCoordinateImage('data:image/webp;base64,abc123', '/assets/default.jpg'),
    false
  );
  assert.equal(
    buildCoordinateCacheKey(21.03364, 105.84651, 'street-map'),
    '21.0336,105.8465:street-map'
  );
});
