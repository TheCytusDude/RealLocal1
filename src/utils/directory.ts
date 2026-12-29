import type {
  Place,
  Review,
  FilterState,
  PriceLevel,
  SortOption,
  GeoCoordinates,
  Coordinates,
  DishMacroProfile,
  MacroLogEntry,
  MacroGoalPreset,
  MacroTotals,
  PortionMultiplier,
  Zone
} from '../types.ts';

export const HOAN_KIEM_BOUNDS = {
  minLat: 21.0200,
  maxLat: 21.0420,
  minLng: 105.8400,
  maxLng: 105.8620
} as const;

export const HOAN_KIEM_MAP_CENTER: GeoCoordinates = {
  lat: 21.0315,
  lng: 105.8518
};

export interface ZoneConfig {
  value: Zone;
  label: string;
  shortLabel: string;
  defaultCoords: GeoCoordinates;
}

export const ALL_ZONES: ZoneConfig[] = [
  { value: 'Old Quarter', label: 'Old Quarter (Phố Cổ)', shortLabel: 'Old Quarter', defaultCoords: { lat: 21.0342, lng: 105.8505 } },
  { value: 'Lake Area', label: 'Lake Area (Bờ Hồ)', shortLabel: 'Lake Area', defaultCoords: { lat: 21.0288, lng: 105.8525 } },
  { value: 'French Quarter', label: 'French Quarter', shortLabel: 'French Quarter', defaultCoords: { lat: 21.0235, lng: 105.8555 } },
  { value: 'Đồng Xuân', label: 'Đồng Xuân & Hàng Khoai', shortLabel: 'Đồng Xuân', defaultCoords: { lat: 21.0382, lng: 105.8495 } },
  { value: 'Cửa Nam', label: 'Cửa Nam & Hàng Bông', shortLabel: 'Cửa Nam', defaultCoords: { lat: 21.0289, lng: 105.8438 } },
  { value: 'Tràng Tiền', label: 'Tràng Tiền & Opera', shortLabel: 'Tràng Tiền', defaultCoords: { lat: 21.0246, lng: 105.8568 } },
  { value: 'Phùng Hưng', label: 'Phùng Hưng & Train St', shortLabel: 'Phùng Hưng', defaultCoords: { lat: 21.0332, lng: 105.8442 } },
  { value: 'Tạ Hiện', label: 'Tạ Hiện & Lương Ngọc Quyến', shortLabel: 'Tạ Hiện', defaultCoords: { lat: 21.0347, lng: 105.8521 } },
  { value: 'Hàng Buồm', label: 'Hàng Buồm & Mã Mây', shortLabel: 'Hàng Buồm', defaultCoords: { lat: 21.0355, lng: 105.8531 } },
  { value: 'Chương Dương', label: 'Chương Dương & Hàm Tử Quan', shortLabel: 'Chương Dương', defaultCoords: { lat: 21.0324, lng: 105.8588 } },
  { value: 'Lý Thường Kiệt', label: 'Lý Thường Kiệt & Trần Hưng Đạo', shortLabel: 'Lý Thường Kiệt', defaultCoords: { lat: 21.0226, lng: 105.8524 } },
  { value: 'Cửa Đông', label: 'Cửa Đông & Lý Nam Đế', shortLabel: 'Cửa Đông', defaultCoords: { lat: 21.0345, lng: 105.8454 } },
  { value: 'Nhà Thờ', label: 'Nhà Thờ & Hàng Trống', shortLabel: 'Nhà Thờ', defaultCoords: { lat: 21.0289, lng: 105.8493 } }
];

export const VALID_ZONE_VALUES: Zone[] = ALL_ZONES.map((z) => z.value);

export const ZONE_CAMERA_PRESETS: Record<
  'all' | Zone,
  { center: GeoCoordinates; zoom: number }
> = {
  all: { center: { lat: 21.0315, lng: 105.8518 }, zoom: 15 },
  'Old Quarter': { center: { lat: 21.0342, lng: 105.8505 }, zoom: 16 },
  'Lake Area': { center: { lat: 21.0288, lng: 105.8525 }, zoom: 16 },
  'French Quarter': { center: { lat: 21.0235, lng: 105.8555 }, zoom: 16 },
  'Đồng Xuân': { center: { lat: 21.0382, lng: 105.8495 }, zoom: 16 },
  'Cửa Nam': { center: { lat: 21.0289, lng: 105.8438 }, zoom: 16 },
  'Tràng Tiền': { center: { lat: 21.0246, lng: 105.8568 }, zoom: 16 },
  'Phùng Hưng': { center: { lat: 21.0332, lng: 105.8442 }, zoom: 16 },
  'Tạ Hiện': { center: { lat: 21.0347, lng: 105.8521 }, zoom: 16 },
  'Hàng Buồm': { center: { lat: 21.0355, lng: 105.8531 }, zoom: 16 },
  'Chương Dương': { center: { lat: 21.0324, lng: 105.8588 }, zoom: 16 },
  'Lý Thường Kiệt': { center: { lat: 21.0226, lng: 105.8524 }, zoom: 16 },
  'Cửa Đông': { center: { lat: 21.0345, lng: 105.8454 }, zoom: 16 },
  'Nhà Thờ': { center: { lat: 21.0289, lng: 105.8493 }, zoom: 16 }
};

export function isValidHoanKiemCoords(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= HOAN_KIEM_BOUNDS.minLat &&
    lat <= HOAN_KIEM_BOUNDS.maxLat &&
    lng >= HOAN_KIEM_BOUNDS.minLng &&
    lng <= HOAN_KIEM_BOUNDS.maxLng
  );
}

export function clampToHoanKiemBounds(lat: number, lng: number): GeoCoordinates {
  const safeLat = Number.isFinite(lat) ? lat : HOAN_KIEM_MAP_CENTER.lat;
  const safeLng = Number.isFinite(lng) ? lng : HOAN_KIEM_MAP_CENTER.lng;
  return {
    lat: Number(
      Math.min(HOAN_KIEM_BOUNDS.maxLat, Math.max(HOAN_KIEM_BOUNDS.minLat, safeLat)).toFixed(4)
    ),
    lng: Number(
      Math.min(HOAN_KIEM_BOUNDS.maxLng, Math.max(HOAN_KIEM_BOUNDS.minLng, safeLng)).toFixed(4)
    )
  };
}

export interface UploadedPlaceEmbedConfig {
  id: string;
  name: string;
  keywords: string[];
  embedUrl: string;
  googleMapsUrl: string;
  address: string;
  zone: 'Old Quarter' | 'Lake Area' | 'French Quarter';
  geoCoordinates: GeoCoordinates;
  rating: number;
  reviewCount: number;
  googleReviewsText: string;
  googleCategory: string;
  openHours: string;
  phone?: string;
  website?: string;
}

export const MULTI_PIN_EMBED_MAP_URL =
  'https://www.google.com/maps/d/embed?mid=1Te7lTjtRVC2YAcvGiKrjkCxQfku3p8M&ehbc=2E312F';

export const UPLOADED_PLACE_MAP_EMBEDS: UploadedPlaceEmbedConfig[] = [
  {
    id: 'place-1',
    name: 'Café Giảng',
    keywords: ['café giảng', 'cafe giang', 'giảng', 'cà phê trứng'],
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1862.0!2d105.8545!3d21.0335!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abc06eb9693d%3A0xf4da708044e6fd6c!2zQ2Fmw6kgR2nhuqNuZw!5e0!3m2!1svi!2s!4v1793098734501!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Caf%C3%A9+Gi%E1%BA%A3ng+39+Nguy%E1%BB%85n+H%E1%BB%AFu+Hu%C3%A2n+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    address: '39 Nguyễn Hữu Huân, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    geoCoordinates: { lat: 21.0335, lng: 105.8545 },
    rating: 4.6,
    reviewCount: 207,
    googleReviewsText: '207 bài viết',
    googleCategory: 'Quán cà phê',
    openHours: '07:00–20:00 (Thứ Sáu–CN: 07:00–21:30)',
    phone: '+84 917 002 299',
    website: 'cafegiang.vn'
  },
  {
    id: 'place-2',
    name: 'Phở Gia Truyền Bát Đàn',
    keywords: ['phở gia truyền bát đàn', 'phở bát đàn', 'pho bat dan', '49 bát đàn'],
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.9764409575464!2d105.84164914239136!3d21.033628637809365!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abbdd58dba3b%3A0x5e1e2c89bfc598b!2zUGjhu58gR2lhIFRydXnhu4FuIELDoXQgxJDDoG4!5e0!3m2!1svi!2s!4v1793098592805!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Ph%E1%BB%9F+Gia+Truy%E1%BB%81n+B%C3%A1t+%C4%90%C3%A0n+49+B%C3%A1t+%C4%90%C3%A0n+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    address: '49 P. Bát Đàn, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    geoCoordinates: { lat: 21.0336, lng: 105.8465 },
    rating: 4.3,
    reviewCount: 5714,
    googleReviewsText: '5.714 bài viết',
    googleCategory: 'Nhà hàng phở',
    openHours: '06:00–11:00 & 17:00–21:30'
  },
  {
    id: 'place-3',
    name: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    keywords: ['vua chả cá', 'vua cha ca', '09 lý thường kiệt', 'chả cá lã vọng', 'chả cá'],
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1862.0!2d105.857!3d21.0211!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab59c1a0c6c5%3A0xdfacac4d3c20b9fb!2zVnVhIENo4bqjIEPDoSAtIDA5IEzDvSBUaMaw4budbmcgS2nhu4d0!5e0!3m2!1svi!2s!4v1793098969207!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Vua+Ch%E1%BA%A3+C%C3%A1+-+09+L%C3%BD+Th%C6%B0%E1%BB%9Dng+Ki%E1%BB%87t+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    address: '9 Lý Thường Kiệt, Phan Chu Trinh (Cửa Nam), Hoàn Kiếm, Hà Nội',
    zone: 'French Quarter',
    geoCoordinates: { lat: 21.0212, lng: 105.857 },
    rating: 4.8,
    reviewCount: 6456,
    googleReviewsText: '6.456 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    openHours: '10:00–14:30 & 17:00–22:00',
    phone: '+84 968 196 625',
    website: 'facebook.com/vuachaca'
  },
  {
    id: 'place-4',
    name: 'Bún Chả Đắc Kim',
    keywords: ['bún chả đắc kim', 'bun cha dac kim', 'bún chả hàng mành', '1 hàng mành'],
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.0109140427608!2d105.8482095!3d21.0322493!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abbe40899a17%3A0x9aa20a2ad5a0f0e4!2zQsO6biBDaOG6oyDEkOG6r2MgS2lt!5e0!3m2!1svi!2s!4v1793098431449!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=B%C3%BAn+Ch%E1%BA%A3+%C4%90%E1%BA%AFc+Kim+1+H%C3%A0ng+M%C3%A0nh+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    address: '1 P. Hàng Mành, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    geoCoordinates: { lat: 21.0322, lng: 105.8482 },
    rating: 3.9,
    reviewCount: 8548,
    googleReviewsText: '8.548 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    openHours: '09:00–21:00',
    phone: '+84 24 3828 7060',
    website: 'bunchahangmanh.vn'
  },
  {
    id: 'place-5',
    name: 'Bánh mì 25',
    keywords: ['bánh mì 25', 'banh mi 25', '25 hàng cá'],
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.9142216944356!2d105.84371144239188!3d21.036117937719098!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab74bb3716b5%3A0xebfbc0d84354deb3!2sBanh%20Mi%2025!5e0!3m2!1svi!2s!4v1793098786105!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Banh+Mi+25+25+H%C3%A0ng+C%C3%A1+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    address: '25 P. Hàng Cá, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    geoCoordinates: { lat: 21.0361, lng: 105.8486 },
    rating: 4.5,
    reviewCount: 17796,
    googleReviewsText: '17.796 bài viết',
    googleCategory: 'Cửa hàng sandwich',
    openHours: '07:00–21:00',
    phone: '+84 942 548 214',
    website: 'banhmi25.net'
  },
  {
    id: 'place-6',
    name: 'Long Vi Dung Nộm Thịt Bò Khô',
    keywords: ['long vi dung', 'nộm bò khô', 'nom bo kho', '23 hồ hoàn kiếm'],
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.015970152076!2d105.850440110323!3d21.03204698758584!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abc0728e68db%3A0x8243816075c118ac!2zTG9uZyBWaSBEdW5nIE7hu5ltIFRo4buLdCBCw7IgS2jDtA!5e0!3m2!1svi!2s!4v1793098536936!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Long+Vi+Dung+N%E1%BB%99m+Th%E1%BB%8Ld+B%C3%B2+Kh%C3%B4+23+H%E1%BB%93+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    address: 'P. Hồ Hoàn Kiếm / 23 P. Hàng Bạc, Hoàn Kiếm, Hà Nội',
    zone: 'Lake Area',
    geoCoordinates: { lat: 21.032, lng: 105.853 },
    rating: 4.0,
    reviewCount: 1703,
    googleReviewsText: '1.703 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '08:30–23:30',
    phone: '+84 904 656 708',
    website: 'foody.vn'
  }
];

export function encodeUrlSafeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary);
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function extractCoordsFromGoogleMapsLink(
  googleMapsUrl?: string | null
): GeoCoordinates | null {
  if (!googleMapsUrl) return null;
  const trimmed = googleMapsUrl.trim();
  if (!trimmed) return null;

  const pbMatch = trimmed.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if (pbMatch) {
    const lat = Number(pbMatch[1]);
    const lng = Number(pbMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  const atMatch = trimmed.match(/@(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  return null;
}

export function extractCidFromGoogleMapsLink(googleMapsUrl?: string | null): string | null {
  if (!googleMapsUrl) return null;
  const match = googleMapsUrl.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i);
  return match ? match[1] : null;
}

export function extractPlaceNameFromGoogleMapsLink(googleMapsUrl?: string | null): string | null {
  if (!googleMapsUrl) return null;
  const match = googleMapsUrl.match(/\/maps\/place\/([^/@?]+)/i);
  if (!match?.[1]) return null;
  try {
    const decoded = decodeURIComponent(match[1].replace(/\+/g, ' ')).trim();
    return decoded || null;
  } catch {
    return null;
  }
}

export function buildGoogleMapsEmbedUrlFromLink(
  googleMapsUrl?: string | null,
  fallbackName?: string,
  fallbackCoords?: GeoCoordinates
): string | null {
  if (!googleMapsUrl) return null;
  const cid = extractCidFromGoogleMapsLink(googleMapsUrl);
  const linkCoords = extractCoordsFromGoogleMapsLink(googleMapsUrl) || fallbackCoords;
  if (!cid || !linkCoords) {
    if (linkCoords) {
      return `https://maps.google.com/maps?ll=${linkCoords.lat},${linkCoords.lng}&q=${linkCoords.lat},${linkCoords.lng}&hl=vi&z=17&output=embed`;
    }
    return null;
  }

  const label = extractPlaceNameFromGoogleMapsLink(googleMapsUrl) || fallbackName || 'Hoàn Kiếm';
  const encodedLabel = encodeUrlSafeBase64Utf8(label);
  const encodedCid = encodeURIComponent(cid);
  return `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1862.0!2d${linkCoords.lng}!3d${linkCoords.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s${encodedCid}!2z${encodedLabel}!5e0!3m2!1svi!2s!4v1775571000000!5m2!1svi!2s`;
}

export function matchUploadedPlaceEmbed(place: {
  id?: string;
  name: string;
}): UploadedPlaceEmbedConfig | null {
  const normalizedName = place.name.toLowerCase().trim();
  const byName = UPLOADED_PLACE_MAP_EMBEDS.find(
    (item) =>
      item.name.toLowerCase() === normalizedName ||
      item.keywords.some((kw) => normalizedName.includes(kw))
  );
  if (byName) return byName;

  if (place.id) {
    const byId = UPLOADED_PLACE_MAP_EMBEDS.find((item) => item.id === place.id);
    if (byId) return byId;
  }
  return null;
}

export function getPlaceEmbedMapUrl(place: {
  id?: string;
  name: string;
  address: string;
  geoCoordinates?: GeoCoordinates;
  embedMapUrl?: string;
  googleMapsUrl?: string;
}): string {
  const linkCid = extractCidFromGoogleMapsLink(place.googleMapsUrl);
  if (linkCid) {
    const builtFromLink = buildGoogleMapsEmbedUrlFromLink(
      place.googleMapsUrl,
      place.name,
      place.geoCoordinates
    );
    if (builtFromLink) return builtFromLink;
  }
  if (place.embedMapUrl && place.embedMapUrl.trim().startsWith('https://www.google.com/maps/embed')) {
    return place.embedMapUrl.trim();
  }
  const matched = matchUploadedPlaceEmbed(place);
  if (matched) {
    return matched.embedUrl;
  }
  const linkCoords = extractCoordsFromGoogleMapsLink(place.googleMapsUrl) || place.geoCoordinates;
  if (linkCoords && Number.isFinite(linkCoords.lat) && Number.isFinite(linkCoords.lng)) {
    return `https://maps.google.com/maps?ll=${linkCoords.lat},${linkCoords.lng}&q=${linkCoords.lat},${linkCoords.lng}&hl=vi&z=17&output=embed`;
  }
  const addr = (place.address || '').trim();
  const lowerAddr = addr.toLowerCase();
  const hasDistrict =
    lowerAddr.includes('hoàn kiếm') ||
    lowerAddr.includes('ba đình') ||
    lowerAddr.includes('hà nội');
  const rawQuery = addr
    ? hasDistrict
      ? `${place.name}, ${addr}`
      : `${place.name}, ${addr}, Hoàn Kiếm, Hà Nội`
    : `${place.name}, Hoàn Kiếm, Hà Nội`;
  const query = encodeURIComponent(rawQuery);
  return `https://www.google.com/maps?q=${query}&hl=vi&z=16&output=embed`;
}

export function buildGoogleMapsPlaceUrl(place: {
  id?: string;
  name: string;
  address: string;
  geoCoordinates: GeoCoordinates;
  googleMapsUrl?: string;
}): string {
  if (place.googleMapsUrl && place.googleMapsUrl.trim().startsWith('http')) {
    return place.googleMapsUrl.trim();
  }
  const matched = matchUploadedPlaceEmbed(place);
  if (matched) {
    return matched.googleMapsUrl;
  }
  const addr = (place.address || '').trim();
  const lowerAddr = addr.toLowerCase();
  const hasDistrict =
    lowerAddr.includes('hoàn kiếm') ||
    lowerAddr.includes('ba đình') ||
    lowerAddr.includes('hà nội');
  const rawQuery = addr
    ? hasDistrict
      ? `${place.name}, ${addr}`
      : `${place.name}, ${addr}, Hoàn Kiếm, Hà Nội`
    : `${place.name}, Hoàn Kiếm, Hà Nội`;
  const queryText = encodeURIComponent(rawQuery);
  return `https://www.google.com/maps/search/?api=1&query=${queryText}`;
}

export function buildGoogleMapsDirectionsUrl(place: {
  name: string;
  address: string;
  geoCoordinates: GeoCoordinates;
  googleMapsUrl?: string;
}): string {
  const linkPlaceName = extractPlaceNameFromGoogleMapsLink(place.googleMapsUrl);
  const displayName = (linkPlaceName || place.name || '').trim();
  const addr = (place.address || '').trim();
  const lowerAddr = addr.toLowerCase();
  const hasDistrict =
    lowerAddr.includes('hoàn kiếm') ||
    lowerAddr.includes('ba đình') ||
    lowerAddr.includes('hà nội');
  const rawQuery = addr
    ? hasDistrict
      ? `${displayName}, ${addr}`
      : `${displayName}, ${addr}, Hoàn Kiếm, Hà Nội`
    : displayName
    ? `${displayName}, Hoàn Kiếm, Hà Nội`
    : `${place.geoCoordinates.lat},${place.geoCoordinates.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(rawQuery)}`;
}

export function isValidGoogleMapsUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 600) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();

  if (host === 'maps.app.goo.gl') {
    return path.length > 1;
  }
  if (host === 'goo.gl') {
    return path.startsWith('/maps/') && path.length > 6;
  }
  if (/^maps\.google\.[a-z.]+$/i.test(host)) {
    return true;
  }
  if (/^(www\.)?google\.[a-z.]+$/i.test(host)) {
    return path === '/maps' || path.startsWith('/maps/');
  }

  return false;
}

export function resolveCoordsFromGoogleMapsLinkOrZone(
  googleMapsUrl: string,
  zone: Zone
): GeoCoordinates {
  const extracted = extractCoordsFromGoogleMapsLink(googleMapsUrl);
  if (extracted && Number.isFinite(extracted.lat) && Number.isFinite(extracted.lng)) {
    return clampToHoanKiemBounds(extracted.lat, extracted.lng);
  }
  const zoneConfig = ALL_ZONES.find((z) => z.value === zone);
  return zoneConfig ? zoneConfig.defaultCoords : HOAN_KIEM_MAP_CENTER;
}

export function isRetiredPlace(place: { id?: string | null; pinNumber?: number | null }): boolean {
  return place.id === 'place-15' || Number(place.pinNumber) === 15;
}

export function resolveSafePinNumber(
  rawPinNumber: number | undefined | null,
  fallbackIndex: number
): number {
  if (typeof rawPinNumber === 'number' && Number.isFinite(rawPinNumber) && rawPinNumber > 0 && rawPinNumber !== 15) {
    return rawPinNumber;
  }
  const sequential = fallbackIndex + 1;
  return sequential >= 15 ? sequential + 1 : sequential;
}



export function latLngToSvgCoords(lat: number, lng: number): Coordinates {
  const clampedLat = Math.min(HOAN_KIEM_BOUNDS.maxLat, Math.max(HOAN_KIEM_BOUNDS.minLat, lat));
  const clampedLng = Math.min(HOAN_KIEM_BOUNDS.maxLng, Math.max(HOAN_KIEM_BOUNDS.minLng, lng));

  const lngRatio =
    (clampedLng - HOAN_KIEM_BOUNDS.minLng) /
    (HOAN_KIEM_BOUNDS.maxLng - HOAN_KIEM_BOUNDS.minLng);
  // Higher latitude is further North (top of SVG = smaller y)
  const latRatio =
    (HOAN_KIEM_BOUNDS.maxLat - clampedLat) /
    (HOAN_KIEM_BOUNDS.maxLat - HOAN_KIEM_BOUNDS.minLat);

  const x = Math.round(180 + lngRatio * 440);
  const y = Math.round(70 + latRatio * 520);
  return { x, y };
}

export function svgCoordsToLatLng(x: number, y: number): GeoCoordinates {
  const clampedX = Math.min(620, Math.max(180, x));
  const clampedY = Math.min(590, Math.max(70, y));

  const lngRatio = (clampedX - 180) / 440;
  const latRatio = (clampedY - 70) / 520;

  const lng = Number(
    (
      HOAN_KIEM_BOUNDS.minLng +
      lngRatio * (HOAN_KIEM_BOUNDS.maxLng - HOAN_KIEM_BOUNDS.minLng)
    ).toFixed(4)
  );
  const lat = Number(
    (
      HOAN_KIEM_BOUNDS.maxLat -
      latRatio * (HOAN_KIEM_BOUNDS.maxLat - HOAN_KIEM_BOUNDS.minLat)
    ).toFixed(4)
  );
  return { lat, lng };
}

export interface ParsedVndPriceRange {
  minVnd: number;
  maxVnd: number;
  avgVnd: number;
  hasExplicitRange: boolean;
}

export function parsePriceRangeVnd(
  place: Pick<Place, 'priceRange' | 'priceLevel'>
): ParsedVndPriceRange {
  const raw = (place.priceRange || '').trim();
  if (raw) {
    const matches: number[] = [];
    // Match VND numbers such as "35.000", "1.500.000", "35,5k", "50k", "50K", "150,000"
    const tokenRegex = /(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?\s*[kK]|\b\d{4,7}\b)/g;
    let m: RegExpExecArray | null;
    while ((m = tokenRegex.exec(raw)) !== null) {
      const token = m[1].trim().toLowerCase();
      let val = 0;
      if (token.endsWith('k')) {
        val = Math.round(parseFloat(token.slice(0, -1).replace(',', '.')) * 1000);
      } else {
        val = parseInt(token.replace(/[.,]/g, ''), 10);
      }
      if (Number.isFinite(val) && val >= 5000 && val <= 10_000_000) {
        matches.push(val);
      }
    }
    if (matches.length > 0) {
      const minVnd = Math.min(...matches);
      const maxVnd = Math.max(...matches);
      return {
        minVnd,
        maxVnd,
        avgVnd: Math.round((minVnd + maxVnd) / 2),
        hasExplicitRange: true
      };
    }
  }

  const level = place.priceLevel ?? 1;
  if (level === 1) {
    return { minVnd: 20000, maxVnd: 50000, avgVnd: 35000, hasExplicitRange: false };
  }
  if (level === 2) {
    return { minVnd: 50000, maxVnd: 110000, avgVnd: 75000, hasExplicitRange: false };
  }
  return { minVnd: 120000, maxVnd: 300000, avgVnd: 180000, hasExplicitRange: false };
}

export function sortPlaces(places: Place[], sortBy: SortOption = 'default'): Place[] {
  const copy = [...places];
  switch (sortBy) {
    case 'rating-desc':
      return copy.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
    case 'reviews-desc':
      return copy.sort((a, b) => b.reviewsCount - a.reviewsCount || b.rating - a.rating);
    case 'price-asc':
      return copy.sort((a, b) => {
        const pa = parsePriceRangeVnd(a);
        const pb = parsePriceRangeVnd(b);
        return pa.avgVnd - pb.avgVnd || a.priceLevel - b.priceLevel || b.rating - a.rating;
      });
    case 'default':
    default:
      return copy;
  }
}

export function filterPlaces(places: Place[], filters: FilterState): Place[] {
  const filtered = places.filter((place) => {
    // Filled vs Open Slot status filter
    if (filters.status === 'filled' && place.isPlaceholder) {
      return false;
    }
    if (filters.status === 'open' && !place.isPlaceholder) {
      return false;
    }

    // Zone filter
    if (filters.zone !== 'all' && place.zone !== filters.zone) {
      return false;
    }

    // Meal filter
    if (filters.meal && !place.meals.includes(filters.meal)) {
      return false;
    }

    // Cuisine filter
    if (filters.cuisine) {
      const targetCuisine = filters.cuisine.toLowerCase();
      let hasCuisine = place.cuisines.some((c) => c.toLowerCase() === targetCuisine);
      if (!hasCuisine && targetCuisine === 'dessert' && !place.isPlaceholder) {
        const dessertKeywords = ['dessert', 'tráng miệng', 'chè', 'sinh tố', 'kem', 'bánh ngọt'];
        const searchable = [
          place.featuredDish,
          place.vietnameseDish,
          ...(place.dishes || place.filters?.dishes || [])
        ]
          .join(' ')
          .toLowerCase();
        hasCuisine =
          place.cuisines.some((c) => c.toLowerCase() === 'tráng miệng') ||
          dessertKeywords.some((kw) => searchable.includes(kw));
      }
      if (!hasCuisine) {
        return false;
      }
    }

    // Dietary filter
    if (filters.dietary) {
      const targetDietary = filters.dietary.toLowerCase();
      const hasDietary = place.dietary.some((d) => d.toLowerCase() === targetDietary);
      if (!hasDietary) {
        return false;
      }
    }

    // Price level filter
    if (filters.priceLevel != null) {
      if (place.isPlaceholder || place.priceLevel !== filters.priceLevel) {
        return false;
      }
    }

    // Precision Max Price (VND) filter
    if (typeof filters.maxPriceVnd === 'number' && filters.maxPriceVnd > 0) {
      if (place.isPlaceholder) {
        return false;
      }
      const parsedPrice = parsePriceRangeVnd(place);
      if (parsedPrice.minVnd > filters.maxPriceVnd) {
        return false;
      }
    }

    // Food macro focus & precision macro range filters (evaluated jointly per dish)
    const needsMacroCheck =
      Boolean(filters.macroFocus) ||
      (typeof filters.maxCalories === 'number' && filters.maxCalories > 0) ||
      (typeof filters.minProtein === 'number' && filters.minProtein > 0);

    if (needsMacroCheck) {
      if (place.isPlaceholder) {
        return false;
      }
      const macrosList = getSimpleDishMacrosForPlace(place);
      if (macrosList.length === 0) {
        return false;
      }
      const matchesAllMacroConstraints = macrosList.some((m) => {
        if (filters.macroFocus === 'light-kcal' && !(m.calories > 0 && m.calories <= 350)) {
          return false;
        }
        if (filters.macroFocus === 'high-protein' && !(m.protein >= 25)) {
          return false;
        }
        if (filters.macroFocus === 'low-carb' && !(m.carbs >= 0 && m.carbs <= 35)) {
          return false;
        }
        if (
          filters.macroFocus === 'balanced' &&
          !(m.calories >= 350 && m.calories <= 550 && m.protein >= 18)
        ) {
          return false;
        }
        if (filters.macroFocus === 'hearty-feast' && !(m.calories >= 600)) {
          return false;
        }
        if (
          typeof filters.maxCalories === 'number' &&
          filters.maxCalories > 0 &&
          !(m.calories > 0 && m.calories <= filters.maxCalories)
        ) {
          return false;
        }
        if (
          typeof filters.minProtein === 'number' &&
          filters.minProtein > 0 &&
          !(m.protein >= filters.minProtein)
        ) {
          return false;
        }
        return true;
      });
      if (!matchesAllMacroConstraints) {
        return false;
      }
    }

    // Min rating filter
    if (filters.minRating > 0 && place.rating < filters.minRating) {
      return false;
    }

    // Specific dish keyword filter
    if (filters.dish) {
      const dishLower = filters.dish.toLowerCase();
      const placeDish = (place.vietnameseDish || place.featuredDish || '').toLowerCase();
      const cleanPlaceDish = extractCleanFoodName(
        place.featuredDish || place.vietnameseDish
      ).toLowerCase();
      const placeName = place.name.toLowerCase();
      const filterDishes = place.dishes || place.filters?.dishes || [];
      const matchesDishTag = filterDishes.some((d) => d.toLowerCase().includes(dishLower));
      if (
        !placeDish.includes(dishLower) &&
        !cleanPlaceDish.includes(dishLower) &&
        !placeName.includes(dishLower) &&
        !matchesDishTag
      ) {
        return false;
      }
    }

    // Badge filter
    if (filters.badge && !place.badges.includes(filters.badge)) {
      return false;
    }

    // Free text search query
    if (filters.searchQuery.trim() !== '') {
      const q = filters.searchQuery.toLowerCase().trim();
      const matchName = place.name.toLowerCase().includes(q);
      const matchDish = (place.vietnameseDish || place.featuredDish || '').toLowerCase().includes(q);
      const matchAddr = place.address.toLowerCase().includes(q);
      const matchZone = place.zone.toLowerCase().includes(q);
      const matchCuisines = place.cuisines.some((c) => c.toLowerCase().includes(q));
      const matchSlot =
        Boolean(place.isPlaceholder) &&
        (`slot #${place.pinNumber}`.includes(q) ||
          `slot ${place.pinNumber}`.includes(q) ||
          'open slot'.includes(q));

      if (!matchName && !matchDish && !matchAddr && !matchZone && !matchCuisines && !matchSlot) {
        return false;
      }
    }

    return true;
  });

  return sortPlaces(filtered, filters.sortBy ?? 'default');
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.status && filters.status !== 'all') count++;
  if (filters.zone !== 'all') count++;
  if (filters.meal !== null) count++;
  if (filters.cuisine) count++;
  if (filters.dietary) count++;
  if (filters.priceLevel != null) count++;
  if (typeof filters.maxPriceVnd === 'number' && filters.maxPriceVnd > 0) count++;
  if (filters.macroFocus != null) count++;
  if (typeof filters.maxCalories === 'number' && filters.maxCalories > 0) count++;
  if (typeof filters.minProtein === 'number' && filters.minProtein > 0) count++;
  if (filters.minRating > 0) count++;
  if (filters.dish !== null) count++;
  if (filters.badge !== null) count++;
  if (filters.searchQuery.trim() !== '') count++;
  return count;
}

export const MIN_RATING_SCORE = 0.0;
export const MAX_RATING_SCORE = 5.0;

export function clampRating(rating: number): number {
  if (!Number.isFinite(rating)) return 0.0;
  const clamped = Math.min(MAX_RATING_SCORE, Math.max(MIN_RATING_SCORE, rating));
  return parseFloat(clamped.toFixed(1));
}

export function recalculatePlaceRating(
  placeReviews: Review[],
  baselineRating: number = 4.5,
  baselineReviewsCount: number = 100
): { rating: number; reviewsCount: number } {
  const safeBaseline = clampRating(baselineRating);
  if (!placeReviews || placeReviews.length === 0) {
    return { rating: safeBaseline, reviewsCount: baselineReviewsCount };
  }

  const totalUserRating = placeReviews.reduce((sum, r) => sum + clampRating(r.rating), 0);
  const totalReviews = baselineReviewsCount + placeReviews.length;
  const weightedScore = (safeBaseline * baselineReviewsCount + totalUserRating) / totalReviews;

  return {
    rating: clampRating(weightedScore),
    reviewsCount: totalReviews
  };
}

export function formatRating(rating: number): string {
  return clampRating(rating).toFixed(1);
}

export const MUST_TRY_RATING_THRESHOLD = 4.8;

export function isMustTryPlace(rating: number): boolean {
  return rating >= MUST_TRY_RATING_THRESHOLD;
}

export function getRatingBubbles(rating: number): Array<'full' | 'half' | 'empty'> {
  const safeRating = clampRating(rating);
  const bubbles: Array<'full' | 'half' | 'empty'> = [];
  for (let i = 1; i <= 5; i++) {
    if (safeRating >= i) {
      bubbles.push('full');
    } else if (safeRating >= i - 0.5) {
      bubbles.push('half');
    } else {
      bubbles.push('empty');
    }
  }
  return bubbles;
}

export interface PinTooltipData {
  id: string;
  pinNumber: number;
  name: string;
  ratingText: string;
  reviewsCount: number;
  primaryDish: string;
  zone: string;
  leftPercent: number;
  topPercent: number;
  placement: 'above' | 'below';
}

export interface MapViewport {
  x: number;
  y: number;
  width: number;
  height: number;
  viewBoxString: string;
  zoom: number;
  zoomPercent: number;
}

export const MIN_MAP_ZOOM = 1;
export const MAX_MAP_ZOOM = 2.05;
export const MAP_ZOOM_STEP = 0.35;
export const DEFAULT_CLUSTER_CENTER = { x: 345, y: 195 };

export function adjustMapZoom(
  currentZoom: number,
  direction: 'in' | 'out' | 'reset'
): number {
  if (direction === 'reset') {
    return MIN_MAP_ZOOM;
  }
  const delta = direction === 'in' ? MAP_ZOOM_STEP : -MAP_ZOOM_STEP;
  const next = Number((currentZoom + delta).toFixed(2));
  return Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, next));
}

export function computeMapViewport(
  zoom: number,
  focusPoint: { x: number; y: number } = DEFAULT_CLUSTER_CENTER,
  panOffset: { x: number; y: number } = { x: 0, y: 0 }
): MapViewport {
  const clampedZoom = Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, zoom));
  if (clampedZoom <= MIN_MAP_ZOOM) {
    return {
      x: 0,
      y: 0,
      width: 800,
      height: 700,
      viewBoxString: '0 0 800 700',
      zoom: 1,
      zoomPercent: 100
    };
  }

  const width = Number((800 / clampedZoom).toFixed(2));
  const height = Number((700 / clampedZoom).toFixed(2));

  const targetCenterX = focusPoint.x + panOffset.x;
  const targetCenterY = focusPoint.y + panOffset.y;

  const rawX = targetCenterX - width / 2;
  const rawY = targetCenterY - height / 2;

  const x = Number(Math.min(800 - width, Math.max(0, rawX)).toFixed(2));
  const y = Number(Math.min(700 - height, Math.max(0, rawY)).toFixed(2));

  return {
    x,
    y,
    width,
    height,
    viewBoxString: `${x} ${y} ${width} ${height}`,
    zoom: clampedZoom,
    zoomPercent: Math.round(clampedZoom * 100)
  };
}

export function getPinTooltipData(
  place: Place,
  viewport: Pick<MapViewport, 'x' | 'y' | 'width' | 'height'> = {
    x: 0,
    y: 0,
    width: 800,
    height: 700
  }
): PinTooltipData {
  const rawLeft = ((place.coordinates.x - viewport.x) / viewport.width) * 100;
  const rawTop = ((place.coordinates.y - viewport.y) / viewport.height) * 100;
  const leftPercent = Number(Math.min(86, Math.max(14, rawLeft)).toFixed(2));
  const topPercent = Number(Math.min(92, Math.max(8, rawTop)).toFixed(2));
  const relativeY = place.coordinates.y - viewport.y;
  const placement = relativeY < viewport.height * 0.2 ? 'below' : 'above';

  return {
    id: place.id,
    pinNumber: place.pinNumber,
    name: place.name,
    ratingText: formatRating(place.rating),
    reviewsCount: place.reviewsCount,
    primaryDish: place.vietnameseDish || place.featuredDish,
    zone: place.zone,
    leftPercent,
    topPercent,
    placement
  };
}

export interface PriceLevelDisplay {
  symbols: string;
  inactiveSymbols: string;
  label: string;
}

export function formatPriceLevel(priceLevel: PriceLevel): PriceLevelDisplay {
  const level = Math.min(3, Math.max(1, priceLevel)) as PriceLevel;
  const symbols = '₫'.repeat(level);
  const inactiveSymbols = '₫'.repeat(3 - level);
  const labels: Record<PriceLevel, string> = {
    1: 'Street-Level Value',
    2: 'Mid-Range Heritage',
    3: 'Specialty Dining'
  };

  return {
    symbols,
    inactiveSymbols,
    label: labels[level]
  };
}

export interface HeatmapZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  intensity: number;
  tier: 'peak' | 'high' | 'moderate';
  placeName: string;
  rating: number;
  neighborCount: number;
}

export function computeDensityHeatmapZones(places: Place[]): HeatmapZone[] {
  if (!places || places.length === 0) {
    return [];
  }

  return places.map((place) => {
    let neighborCount = 0;
    let nearbyHighRatedBoost = 0;

    for (const other of places) {
      if (other.id === place.id) continue;
      const dx = place.coordinates.x - other.coordinates.x;
      const dy = place.coordinates.y - other.coordinates.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 145) {
        neighborCount += 1;
        nearbyHighRatedBoost += Math.max(0, (other.rating - 4.2) * 0.12);
      }
    }

    const ratingScore = Math.max(0.2, Math.min(1, (place.rating - 4.0) / 0.9));
    const densityScore = Math.min(0.45, neighborCount * 0.12 + nearbyHighRatedBoost);
    const intensity = Number(Math.min(1, Math.max(0.35, ratingScore * 0.65 + densityScore)).toFixed(2));
    const radius = Math.round(78 + intensity * 56);

    const tier: 'peak' | 'high' | 'moderate' =
      intensity >= 0.72 ? 'peak' : intensity >= 0.55 ? 'high' : 'moderate';

    return {
      id: `heat-${place.id}`,
      x: place.coordinates.x,
      y: place.coordinates.y,
      radius,
      intensity,
      tier,
      placeName: place.name,
      rating: place.rating,
      neighborCount
    };
  });
}

export const MACRO_GOAL_PRESETS: MacroGoalPreset[] = [
  {
    id: 'street-crawl',
    name: 'Full Old Quarter Crawl',
    subtitle: 'Balanced 3–4 stop walking street food itinerary (12,000+ steps)',
    calories: 2200,
    protein: 115,
    carbs: 245,
    fat: 80,
    sodiumLimit: 2600
  },
  {
    id: 'high-protein',
    name: 'High-Protein Local',
    subtitle: 'Prioritizes grilled fish, beef brisket phở, and extra meat portions',
    calories: 2000,
    protein: 145,
    carbs: 175,
    fat: 72,
    sodiumLimit: 2400
  },
  {
    id: 'light-tasting',
    name: 'Light Tasting Walk',
    subtitle: 'Half-portions & shared bowls across Hoàn Kiếm without food coma',
    calories: 1500,
    protein: 85,
    carbs: 155,
    fat: 55,
    sodiumLimit: 2000
  }
];

export const VDD_AUTHORITY_LABEL =
  'Bộ Y Tế — Viện Dinh Dưỡng (National Institute of Nutrition of Vietnam)';

export const CANONICAL_DISH_MACROS: Record<string, DishMacroProfile> = {
  'place-1': {
    id: 'place-1',
    placeId: 'place-1',
    placeName: 'Café Giảng',
    dishName: 'Cà phê trứng (Egg coffee)',
    vietnameseTitle: 'Cà phê trứng',
    englishTitle: 'Egg coffee',
    vddCode: 'SFF-113060',
    vddPdfUrl: '/assets/aistudio/Egg_coffee_1c1c4396.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 standard VDD cup (80g: 55g egg yolk, 15g condensed milk, 10g black coffee)',
    totalWeightG: 80.0,
    calories: 228.8,
    protein: 8.7,
    carbs: 8.7,
    fat: 17.7,
    fiber: 0,
    sodium: 78.7,
    satietyTag: 'Rich Custard Energy • VDD SFF-113060',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (SFF-113060) analysis: 55g whipped egg yolk (179.6 kcal), 15g sweetened condensed milk (49.1 kcal), and 10g black coffee (0.1 kcal). High in Vitamin A (544.8 µg) and MUFA+PUFA (9.2g).',
    ingredients: [
      { nameVi: 'Lòng đỏ trứng gà', nameEn: 'Egg yolk', weightG: 55.0, calories: 179.6 },
      { nameVi: 'Sữa đặc', nameEn: 'Condensed milk', weightG: 15.0, calories: 49.1 },
      { nameVi: 'Cà phê đen', nameEn: 'Black coffee', weightG: 10.0, calories: 0.1 }
    ],
    micronutrients: {
      vitaminAUg: 544.8,
      calciumMg: 116.5,
      ironMg: 3.9,
      zincMg: 2.2,
      magnesiumMg: 11.9,
      potassiumMg: 153.5,
      sodiumMg: 78.7,
      saltEquivalentG: 0.1,
      cholesterolMg: 1105.1,
      mufaPufaG: 9.2
    },
    modifiers: [
      {
        id: 'mod-less-condensed',
        label: 'Ít sữa đặc (Half Condensed Milk -7.5g)',
        vietnameseNote: '-24.6 kcal, -4.1g sugar carbs',
        caloriesDelta: -24.6,
        proteinDelta: -0.6,
        carbsDelta: -4.1,
        fatDelta: -0.7,
        sodiumDelta: -10
      },
      {
        id: 'mod-extra-yolk',
        label: 'Thêm kem trứng (+27.5g Whipped Egg Yolk)',
        vietnameseNote: '+89.8 kcal, +4.4g protein',
        caloriesDelta: 89.8,
        proteinDelta: 4.4,
        carbsDelta: 0.5,
        fatDelta: 8.2,
        sodiumDelta: 22
      },
      {
        id: 'mod-cacao-egg',
        label: 'Cacao trứng (Add Rich Cacao Base)',
        vietnameseNote: 'Rich cocoa antioxidants & fiber',
        caloriesDelta: 28,
        proteinDelta: 1.2,
        carbsDelta: 4.5,
        fatDelta: 0.8,
        sodiumDelta: 5,
        fiberDelta: 1.8
      }
    ]
  },
  'place-2': {
    id: 'place-2',
    placeId: 'place-2',
    placeName: 'Phở Gia Truyền Bát Đàn',
    dishName: 'Phở bò tái (Noodle soup with eye round steak and meat balls)',
    vietnameseTitle: 'Phở bò tái',
    englishTitle: 'Noodle soup with eye round steak and meat balls',
    vddCode: 'HAN-113047',
    vddPdfUrl: '/assets/aistudio/Noodle_soup_with_eye_round_steak_and_meat_balls_62d9735a.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 standard VDD bowl with quẩy (313g solids + bone broth)',
    totalWeightG: 313.0,
    calories: 441.7,
    protein: 22.6,
    carbs: 72.1,
    fat: 7.0,
    fiber: 2.2,
    sodium: 63.2,
    satietyTag: 'High-Protein Beef & Noodle Soup • VDD HAN-113047',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (HAN-113047) analysis: 162g bánh phở (228.7 kcal), 64g Grade I eye-round beef (75.6 kcal), 42g bánh quẩy crullers (123.8 kcal), 28g scallion (7.3 kcal), 6g onion (3.1 kcal), 9g lime (2.5 kcal), 2g red chili (0.6 kcal), and broth.',
    ingredients: [
      { nameVi: 'Bánh phở', nameEn: 'Flat rice noodles', weightG: 162.0, calories: 228.7 },
      { nameVi: 'Bánh quẩy', nameEn: 'Fried dough sticks (crullers)', weightG: 42.0, calories: 123.8 },
      { nameVi: 'Thịt bò loại I', nameEn: 'Grade I eye-round beef', weightG: 64.0, calories: 75.6 },
      { nameVi: 'Hành lá', nameEn: 'Scallions / spring onion', weightG: 28.0, calories: 7.3 },
      { nameVi: 'Hành tây', nameEn: 'Sliced onion', weightG: 6.0, calories: 3.1 },
      { nameVi: 'Chanh', nameEn: 'Fresh lime', weightG: 9.0, calories: 2.5 },
      { nameVi: 'Ớt đỏ', nameEn: 'Red chili', weightG: 2.0, calories: 0.6 },
      { nameVi: 'Nước dùng', nameEn: 'Simmered bone broth', weightG: 300.0, calories: null, note: 'Included in total' }
    ],
    micronutrients: {
      vitaminAUg: 35.1,
      betaCaroteneUg: 416.1,
      vitaminCMg: 28.8,
      calciumMg: 62.0,
      ironMg: 2.9,
      zincMg: 1.6,
      magnesiumMg: 27.1,
      sodiumMg: 63.2,
      saltEquivalentG: 0.1,
      cholesterolMg: 37.8
    },
    modifiers: [
      {
        id: 'mod-skip-quay',
        label: 'Không ăn bánh quẩy (Skip 42g Fried Crullers)',
        vietnameseNote: 'Removes 42g bánh quẩy (-123.8 kcal)',
        caloriesDelta: -123.8,
        proteinDelta: -3.2,
        carbsDelta: -18.5,
        fatDelta: -4.1,
        sodiumDelta: -18
      },
      {
        id: 'mod-light-noodles',
        label: 'Ít bánh phở (-50g Rice Noodles)',
        vietnameseNote: '-70.6 kcal, lighter carb load',
        caloriesDelta: -70.6,
        proteinDelta: -1.6,
        carbsDelta: -16.0,
        fatDelta: -0.2,
        sodiumDelta: 0
      },
      {
        id: 'mod-poached-egg',
        label: 'Thêm 1 trứng gà chần (Add Poached Egg)',
        vietnameseNote: '+6.3g complete protein',
        caloriesDelta: 72.0,
        proteinDelta: 6.3,
        carbsDelta: 0.6,
        fatDelta: 4.8,
        sodiumDelta: 70
      },
      {
        id: 'mod-half-broth',
        label: 'Thêm thịt bò tái (+50g Extra Grade I Beef)',
        vietnameseNote: '+59.1 kcal, +10.5g lean beef protein',
        caloriesDelta: 59.1,
        proteinDelta: 10.5,
        carbsDelta: 0,
        fatDelta: 1.9,
        sodiumDelta: 25
      }
    ]
  },
  'place-3': {
    id: 'place-3',
    placeId: 'place-3',
    placeName: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    dishName: 'Chả cá lã vọng (Rice vermicelli with fried fish-paste, La Vong style)',
    vietnameseTitle: 'Chả cá lã vọng',
    englishTitle: 'Rice vermicelli with fried fish-paste (La Vong style)',
    vddCode: 'SFF-111017',
    vddPdfUrl: '/assets/aistudio/Rice_vermicelli_with_fried_fish-paste__La_Vong_style__3455ca9d.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 standard VDD skillet set (569g total)',
    totalWeightG: 569.0,
    calories: 666.1,
    protein: 39.9,
    carbs: 87.3,
    fat: 17.5,
    fiber: 4.8,
    sodium: 1771.0,
    satietyTag: 'High-Calcium & MUFA/PUFA Fish • VDD SFF-111017',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (SFF-111017) analysis: 227g bún tươi (253.3 kcal), 144g fried Hemibagrus catfish (127.5 kcal), 33g roasted peanuts (200.2 kcal), 59g shrimp paste with lemon & sugar (53.9 kcal), 49g scallion (12.7 kcal), 22g dill (9.2 kcal), 20g fresh onion (5.4 kcal), 9g coriander (1.8 kcal), 6g chili (1.8 kcal). Rich in Calcium (499.2 mg) and Magnesium (233.9 mg).',
    ingredients: [
      { nameVi: 'Bún tươi', nameEn: 'Rice vermicelli', weightG: 227.0, calories: 253.3 },
      { nameVi: 'Lạc rang', nameEn: 'Roasted peanut', weightG: 33.0, calories: 200.2 },
      { nameVi: 'Cá lăng rán', nameEn: 'Fried catfish (Hemibagrus)', weightG: 144.0, calories: 127.5 },
      { nameVi: 'Mắm tôm + chanh đường', nameEn: 'Shrimp paste + lemon + sugar', weightG: 59.0, calories: 53.9 },
      { nameVi: 'Hành lá', nameEn: 'Welsh onion (scallion)', weightG: 49.0, calories: 12.7 },
      { nameVi: 'Thì là', nameEn: 'Fresh dill', weightG: 22.0, calories: 9.2 },
      { nameVi: 'Hành củ tươi', nameEn: 'Fresh onions', weightG: 20.0, calories: 5.4 },
      { nameVi: 'Rau mùi', nameEn: 'Coriander', weightG: 9.0, calories: 1.8 },
      { nameVi: 'Ớt', nameEn: 'Chili', weightG: 6.0, calories: 1.8 }
    ],
    micronutrients: {
      vitaminAUg: 151.7,
      calciumMg: 499.2,
      ironMg: 3.1,
      zincMg: 1.7,
      magnesiumMg: 233.9,
      potassiumMg: 543.9,
      sodiumMg: 1771.0,
      saltEquivalentG: 4.4,
      cholesterolMg: 65.0,
      mufaPufaG: 14.0
    },
    modifiers: [
      {
        id: 'mod-extra-fish',
        label: 'Thêm cá lăng (+100g Extra Grilled Catfish)',
        vietnameseNote: '+88.5 kcal, +19.0g lean fish protein',
        caloriesDelta: 88.5,
        proteinDelta: 19.0,
        carbsDelta: 0,
        fatDelta: 1.5,
        sodiumDelta: 120
      },
      {
        id: 'mod-extra-dill-herbs',
        label: 'Gấp đôi thì là & hành hoa (+22g Dill & +49g Scallion)',
        vietnameseNote: '+21.9 kcal, +2.8g prebiotic herb fiber',
        caloriesDelta: 21.9,
        proteinDelta: 1.5,
        carbsDelta: 4.1,
        fatDelta: 0.2,
        sodiumDelta: 15,
        fiberDelta: 2.8
      },
      {
        id: 'mod-skip-peanuts',
        label: 'Không ăn lạc rang (Skip 33g Roasted Peanuts)',
        vietnameseNote: '-200.2 kcal, -14.7g fat',
        caloriesDelta: -200.2,
        proteinDelta: -9.1,
        carbsDelta: -5.1,
        fatDelta: -14.7,
        sodiumDelta: -6
      }
    ]
  },
  'place-4': {
    id: 'place-4',
    placeId: 'place-4',
    placeName: 'Bún Chả Đắc Kim',
    dishName: 'Bún chả (Grilled Pork with Vermicelli Noodles)',
    vietnameseTitle: 'Bún chả',
    englishTitle: 'Grilled Pork with Vermicelli Noodles',
    vddCode: 'HAN-113016',
    vddPdfUrl: '/assets/aistudio/Grilled_Pork_with_Vermicelli_Noodles_d7ef1fa8.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 full VDD tray (955.7g total: 397g bún, 163g grilled pork, 250g broth, herbs)',
    totalWeightG: 955.7,
    calories: 1230.6,
    protein: 44.8,
    carbs: 133.5,
    fat: 57.5,
    fiber: 4.5,
    sodium: 3430.0,
    satietyTag: 'Hearty Charcoal Pork Feast • VDD HAN-113016',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (HAN-113016) analysis: 397g fresh rice vermicelli (443.1 kcal), 163g charcoal-grilled pork patties (653.7 kcal), 250g dipping fish sauce broth (91.6 kcal), 101g green papaya (30.8 kcal), 19g lettuce (3.2 kcal), 9.7g lime (2.7 kcal), 4g carrot (1.8 kcal), 5g Vietnamese balm (1.8 kcal), 5g basil (1.6 kcal), and 2g coriander (0.4 kcal).',
    ingredients: [
      { nameVi: 'Chả viên nướng', nameEn: 'Charcoal-grilled pork patties', weightG: 163.0, calories: 653.7 },
      { nameVi: 'Bún tươi', nameEn: 'Fresh rice vermicelli', weightG: 397.0, calories: 443.1 },
      { nameVi: 'Nước chấm pha', nameEn: 'Seasoned fish sauce broth', weightG: 250.0, calories: 91.6 },
      { nameVi: 'Đu đủ xanh', nameEn: 'Pickled green papaya', weightG: 101.0, calories: 30.8 },
      { nameVi: 'Rau xà lách', nameEn: 'Fresh lettuce', weightG: 19.0, calories: 3.2 },
      { nameVi: 'Chanh', nameEn: 'Fresh lime', weightG: 9.7, calories: 2.7 },
      { nameVi: 'Cà rốt', nameEn: 'Pickled carrot', weightG: 4.0, calories: 1.8 },
      { nameVi: 'Rau kinh giới', nameEn: 'Vietnamese balm / marjoram', weightG: 5.0, calories: 1.8 },
      { nameVi: 'Rau húng', nameEn: 'Sweet basil', weightG: 5.0, calories: 1.6 },
      { nameVi: 'Rau mùi', nameEn: 'Coriander', weightG: 2.0, calories: 0.4 }
    ],
    micronutrients: {
      vitaminAUg: 83.3,
      betaCaroteneUg: 932.2,
      vitaminCMg: 60.5,
      calciumMg: 243.1,
      ironMg: 4.6,
      zincMg: 4.7,
      magnesiumMg: 70.3,
      sodiumMg: 3430.0,
      saltEquivalentG: 8.5,
      cholesterolMg: 0
    },
    modifiers: [
      {
        id: 'mod-add-nem-cua',
        label: 'Thêm nem cua bể (+90g Crab Spring Roll — SFF-113017)',
        vietnameseNote: '+130.4 kcal from VDD SFF-113017 roll',
        caloriesDelta: 130.4,
        proteinDelta: 4.8,
        carbsDelta: 18.2,
        fatDelta: 4.1,
        sodiumDelta: 240
      },
      {
        id: 'mod-lean-pork-only',
        label: 'Chọn chả nạc ít mỡ (-30% Pork Fat)',
        vietnameseNote: '-145 kcal, -17g saturated fat',
        caloriesDelta: -145.0,
        proteinDelta: 2.0,
        carbsDelta: 0,
        fatDelta: -17.0,
        sodiumDelta: -120
      },
      {
        id: 'mod-half-bun',
        label: 'Nửa suất bún tươi (-200g Rice Vermicelli)',
        vietnameseNote: '-223.2 kcal, -51.4g carbs',
        caloriesDelta: -223.2,
        proteinDelta: -3.4,
        carbsDelta: -51.4,
        fatDelta: -0.4,
        sodiumDelta: 0,
        fiberDelta: 1.5
      }
    ]
  },
  'place-4-nem-cua-be': {
    id: 'place-4-nem-cua-be',
    placeId: 'place-4',
    placeName: 'Bún Chả Đắc Kim',
    dishName: 'Bún nem cua bể (Rice vermicelli with Crab spring rolls)',
    vietnameseTitle: 'Bún nem cua bể',
    englishTitle: 'Rice vermicelli with Crab spring rolls',
    vddCode: 'SFF-113017',
    vddPdfUrl: '/assets/aistudio/Rice_vermicelli_with_Crab_spring_rolls_7347095d.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 standard VDD portion (766.7g total: 300g bún, 90g crab rolls, 250g sauce, herbs)',
    totalWeightG: 766.7,
    calories: 596.3,
    protein: 13.4,
    carbs: 119.7,
    fat: 7.1,
    fiber: 3.8,
    sodium: 3568.0,
    satietyTag: 'Crispy Crab Roll Specialty • VDD SFF-113017',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (SFF-113017) analysis: 300g fresh rice noodle (335.1 kcal), 90g crispy crab/seafood spring rolls (130.4 kcal), 250g dipping fish sauce (91.6 kcal), 100g green papaya (30.5 kcal), 9.7g lime (2.7 kcal), 5g carrot (2.2 kcal), 5g sweet marjoram (1.8 kcal), 5g basil (1.6 kcal), and 2g coriander (0.4 kcal). High in Potassium (689 mg) and Calcium (234 mg).',
    ingredients: [
      { nameVi: 'Bún tươi', nameEn: 'Rice noodle (vermicelli)', weightG: 300.0, calories: 335.1 },
      { nameVi: 'Nem hải sản (cua bể)', nameEn: 'Seafood / crab spring rolls', weightG: 90.0, calories: 130.4 },
      { nameVi: 'Nước chấm pha', nameEn: 'Dipping sauce (fish sauce)', weightG: 250.0, calories: 91.6 },
      { nameVi: 'Đu đủ xanh', nameEn: 'Green papaya', weightG: 100.0, calories: 30.5 },
      { nameVi: 'Chanh', nameEn: 'Fresh lime', weightG: 9.7, calories: 2.7 },
      { nameVi: 'Cà rốt', nameEn: 'Carrot', weightG: 5.0, calories: 2.2 },
      { nameVi: 'Rau kinh giới', nameEn: 'Sweet marjoram', weightG: 5.0, calories: 1.8 },
      { nameVi: 'Rau húng', nameEn: 'Sweet basil', weightG: 5.0, calories: 1.6 },
      { nameVi: 'Rau mùi', nameEn: 'Coriander', weightG: 2.0, calories: 0.4 }
    ],
    micronutrients: {
      vitaminAUg: 148.1,
      calciumMg: 234.0,
      ironMg: 4.0,
      zincMg: 1.0,
      magnesiumMg: 147.5,
      potassiumMg: 689.0,
      sodiumMg: 3568.0,
      saltEquivalentG: 8.9,
      cholesterolMg: 100.3,
      mufaPufaG: 0.4,
      transfatMg: 0
    },
    modifiers: [
      {
        id: 'mod-extra-nem-cua',
        label: 'Thêm 1 nem cua bể (+90g Extra Crab Roll)',
        vietnameseNote: '+130.4 kcal, crispy crab & wood-ear filling',
        caloriesDelta: 130.4,
        proteinDelta: 4.8,
        carbsDelta: 18.2,
        fatDelta: 4.1,
        sodiumDelta: 240
      },
      {
        id: 'mod-half-bun-nem',
        label: 'Nửa đĩa bún tươi (-150g Rice Noodle)',
        vietnameseNote: '-167.6 kcal, -38.5g carbs',
        caloriesDelta: -167.6,
        proteinDelta: -2.5,
        carbsDelta: -38.5,
        fatDelta: -0.3,
        sodiumDelta: 0
      },
      {
        id: 'mod-light-sauce-nem',
        label: 'Chấm ít nước mắm pha (-50% Dipping Fish Sauce)',
        vietnameseNote: '-45.8 kcal, cuts sodium by 1,600mg',
        caloriesDelta: -45.8,
        proteinDelta: -0.8,
        carbsDelta: -10.6,
        fatDelta: 0,
        sodiumDelta: -1600
      }
    ]
  },
  'place-5': {
    id: 'place-5',
    placeId: 'place-5',
    placeName: 'Bánh mì 25',
    dishName: 'Bánh mì thập cẩm (Mixed Vietnamese baguette)',
    vietnameseTitle: 'Bánh mì thập cẩm',
    englishTitle: 'Mixed Vietnamese baguette',
    vddCode: 'HAN-112048',
    vddPdfUrl: '/assets/aistudio/Mixed_Vietnamese_baguette_1b7086bb.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 standard VDD baguette (229g total)',
    totalWeightG: 229.0,
    calories: 678.8,
    protein: 30.6,
    carbs: 48.1,
    fat: 40.5,
    fiber: 2.8,
    sodium: 173.4,
    satietyTag: 'High-Vitamin A & Iron Handheld • VDD HAN-112048',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (HAN-112048) analysis: 71g crusty baguette (177.5 kcal), 65g liver pâté (212.0 kcal), 38g cold cuts/ham (120.9 kcal), 30g fried pork belly (98.5 kcal), 6g butter (45.3 kcal), 6g pork floss (22.1 kcal), and 13g cucumber (2.3 kcal). Exceptionally rich in Vitamin A (775.3 µg) and Iron (5.7 mg).',
    ingredients: [
      { nameVi: 'Pate gan', nameEn: 'Liver pâté', weightG: 65.0, calories: 212.0 },
      { nameVi: 'Bánh mỳ', nameEn: 'Vietnamese baguette', weightG: 71.0, calories: 177.5 },
      { nameVi: 'Thịt nguội', nameEn: 'Vietnamese cold cuts / ham', weightG: 38.0, calories: 120.9 },
      { nameVi: 'Thịt lợn ba chỉ rán', nameEn: 'Fried pork belly / char siu', weightG: 30.0, calories: 98.5 },
      { nameVi: 'Bơ', nameEn: 'Butter spread', weightG: 6.0, calories: 45.3 },
      { nameVi: 'Ruốc thịt lợn', nameEn: 'Shredded pork floss', weightG: 6.0, calories: 22.1 },
      { nameVi: 'Dưa chuột', nameEn: 'Fresh cucumber slices', weightG: 13.0, calories: 2.3 }
    ],
    micronutrients: {
      vitaminAUg: 775.3,
      betaCaroteneUg: 27.4,
      vitaminCMg: 1.4,
      calciumMg: 49.2,
      ironMg: 5.7,
      zincMg: 0.8,
      magnesiumMg: 78.1,
      sodiumMg: 173.4,
      saltEquivalentG: 0.4,
      cholesterolMg: 159.3
    },
    modifiers: [
      {
        id: 'mod-no-pate',
        label: 'Không bơ & giảm nửa pate (-6g Butter & -32.5g Pâté)',
        vietnameseNote: '-151.3 kcal, -14.2g fat',
        caloriesDelta: -151.3,
        proteinDelta: -4.6,
        carbsDelta: -1.2,
        fatDelta: -14.2,
        sodiumDelta: -65
      },
      {
        id: 'mod-extra-pork-egg',
        label: 'Thêm thịt nướng & trứng ốp (Add Grilled Pork & Egg)',
        vietnameseNote: '+145 kcal, +14g protein boost',
        caloriesDelta: 145.0,
        proteinDelta: 14.0,
        carbsDelta: 1.0,
        fatDelta: 9.0,
        sodiumDelta: 190
      },
      {
        id: 'mod-tofu-vegan',
        label: 'Đổi nhân chay đậu phụ & nấm (Swap to Vegan Tofu & Mushroom)',
        vietnameseNote: 'Plant-based & lower fat (-240 kcal)',
        caloriesDelta: -240.0,
        proteinDelta: -11.0,
        carbsDelta: 3.5,
        fatDelta: -21.0,
        sodiumDelta: -50,
        fiberDelta: 3.5
      }
    ]
  },
  'place-6': {
    id: 'place-6',
    placeId: 'place-6',
    placeName: 'Long Vi Dung Nộm Thịt Bò Khô',
    dishName: 'Nộm bò khô (Dried beef salad)',
    vietnameseTitle: 'Nộm bò khô',
    englishTitle: 'Dried beef salad',
    vddCode: 'HAN-112061',
    vddPdfUrl: '/assets/aistudio/Dried_beef_salad_8e7d94ec.pdf',
    vddSourceAuthority: VDD_AUTHORITY_LABEL,
    servingSizeLabel: '1 standard VDD plate (368g total: 15 traditional ingredients)',
    totalWeightG: 368.0,
    calories: 397.6,
    protein: 30.4,
    carbs: 25.1,
    fat: 19.4,
    fiber: 5.2,
    sodium: 2522.9,
    satietyTag: 'High-Iron & Beta-Carotene Crunch • VDD HAN-112061',
    nutritionNote:
      'Official Bộ Y Tế — Viện Dinh Dưỡng (HAN-112061) 15-ingredient breakdown: 180g sweet-sour dressing (66.3 kcal), 66g green papaya (24.6 kcal), 16g roasted peanuts (97.1 kcal), 18g fried gizzard (43.3 kcal), 16g fried cartilage (36.3 kcal), 6g crispy lard (29.9 kcal), 10g fried beef spleen (22.8 kcal), 9g braised beef (20.4 kcal), 8g boiled beef (17.6 kcal), 6g dried beef jerky (14.3 kcal), plus carrot, herbs, and fried garlic. Rich in Beta-carotene (1,143.4 µg), Vitamin C (67.8 mg), and Iron (6.2 mg).',
    ingredients: [
      { nameVi: 'Lạc rang', nameEn: 'Roasted peanuts', weightG: 16.0, calories: 97.1 },
      { nameVi: 'Nước trộn', nameEn: 'Sweet & sour dressing', weightG: 180.0, calories: 66.3 },
      { nameVi: 'Mề gà chiên', nameEn: 'Fried chicken gizzard', weightG: 18.0, calories: 43.3 },
      { nameVi: 'Sụn rán', nameEn: 'Fried cartilage', weightG: 16.0, calories: 36.3 },
      { nameVi: 'Tóp mỡ', nameEn: 'Crispy pork lard', weightG: 6.0, calories: 29.9 },
      { nameVi: 'Đu đủ', nameEn: 'Shredded green papaya', weightG: 66.0, calories: 24.6 },
      { nameVi: 'Lách bò chiên', nameEn: 'Fried beef spleen', weightG: 10.0, calories: 22.8 },
      { nameVi: 'Thịt bò hầm', nameEn: 'Braised beef', weightG: 9.0, calories: 20.4 },
      { nameVi: 'Thịt bò luộc', nameEn: 'Boiled beef', weightG: 8.0, calories: 17.6 },
      { nameVi: 'Thịt bò khô', nameEn: 'Spiced dried beef jerky', weightG: 6.0, calories: 14.3 },
      { nameVi: 'Cuống lợn chiên', nameEn: 'Fried pork aorta', weightG: 7.0, calories: 7.7 },
      { nameVi: 'Dạ dày lợn luộc', nameEn: 'Boiled pork stomach', weightG: 5.0, calories: 5.3 },
      { nameVi: 'Tỏi cháy', nameEn: 'Crispy fried garlic', weightG: 4.0, calories: 5.0 },
      { nameVi: 'Cà rốt', nameEn: 'Shredded carrot', weightG: 10.0, calories: 4.5 },
      { nameVi: 'Rau kinh giới', nameEn: 'Vietnamese balm', weightG: 7.0, calories: 2.5 }
    ],
    micronutrients: {
      vitaminAUg: 148.8,
      betaCaroteneUg: 1143.4,
      vitaminCMg: 67.8,
      calciumMg: 103.3,
      ironMg: 6.2,
      zincMg: 3.0,
      magnesiumMg: 122.4,
      sodiumMg: 2522.9,
      saltEquivalentG: 6.3,
      cholesterolMg: 133.3
    },
    modifiers: [
      {
        id: 'mod-banh-bot-loc',
        label: 'Thêm 4 bánh bột lọc (Add 4 Tapioca Dumplings)',
        vietnameseNote: 'Classic Lake Area side combo (+180 kcal)',
        caloriesDelta: 180.0,
        proteinDelta: 6.0,
        carbsDelta: 28.0,
        fatDelta: 5.0,
        sodiumDelta: 210
      },
      {
        id: 'mod-extra-bo-kho',
        label: 'Thêm thịt bò khô & bò luộc (+20g Extra Beef)',
        vietnameseNote: '+45.0 kcal, +9.5g lean protein',
        caloriesDelta: 45.0,
        proteinDelta: 9.5,
        carbsDelta: 1.5,
        fatDelta: 1.2,
        sodiumDelta: 140
      },
      {
        id: 'mod-light-dressing',
        label: 'Ít nước trộn & bỏ tóp mỡ (Half Dressing & No Pork Lard)',
        vietnameseNote: '-63.1 kcal, -1,100mg sodium',
        caloriesDelta: -63.1,
        proteinDelta: -0.8,
        carbsDelta: -7.8,
        fatDelta: -3.2,
        sodiumDelta: -1100
      }
    ]
  }
};

export const SPECIALTY_PLACE_MACROS: Record<string, DishMacroProfile> = {
  'place-7': {
    id: 'place-7',
    placeId: 'place-7',
    placeName: 'Bún Chả Hùng Lẩu',
    dishName: 'Bún chả Hùng Lẩu (1 suất)',
    vietnameseTitle: 'Bún chả',
    englishTitle: 'Charcoal grilled pork & rice vermicelli',
    servingSizeLabel: '1 standard street portion (bún + chả nướng + nước chấm)',
    calories: 645,
    protein: 28.5,
    carbs: 72.0,
    fat: 26.8,
    fiber: 3.4,
    sodium: 1620,
    satietyTag: 'Balanced Charcoal Pork & Vermicelli',
    nutritionNote: '240g bún tươi, 115g chả miếng & chả băm nướng than hoa, đu đủ ngâm giấm và rau sống.',
    modifiers: []
  },
  'place-8': {
    id: 'place-8',
    placeId: 'place-8',
    placeName: 'Miến lươn Chân Cầm',
    dishName: 'Miến lươn giòn / nước (1 bát)',
    vietnameseTitle: 'Miến lươn',
    englishTitle: 'Crispy eel glass noodle soup',
    servingSizeLabel: '1 standard bowl (~420g)',
    calories: 385,
    protein: 22.4,
    carbs: 48.0,
    fat: 11.2,
    fiber: 2.1,
    sodium: 1280,
    satietyTag: 'Lean Crispy Eel & Mung Bean Noodle',
    nutritionNote: 'Miến dong truyền thống kết hợp lươn đồng chiên giòn, hành phi, rau răm và nước dùng ninh xương lươn.',
    modifiers: []
  },
  'place-9': {
    id: 'place-9',
    placeId: 'place-9',
    placeName: 'Sinh tố Hoa Béo',
    dishName: 'Sinh tố bơ xoài sữa đặc (1 ly)',
    vietnameseTitle: 'Sinh tố bơ xoài',
    englishTitle: 'Avocado & mango smoothie',
    servingSizeLabel: '1 tall glass (350ml)',
    calories: 295,
    protein: 4.5,
    carbs: 34.0,
    fat: 16.5,
    fiber: 5.2,
    sodium: 45,
    satietyTag: 'Fresh Avocado Healthy Fats',
    nutritionNote: 'Bơ sáp dẻo xay cùng xoài chín, sữa tươi và sữa đặc.',
    modifiers: []
  },
  'place-10': {
    id: 'place-10',
    placeId: 'place-10',
    placeName: 'Bánh Mỳ Cô Nga',
    dishName: 'Bánh mỳ pate trứng kẹp (1 ổ)',
    vietnameseTitle: 'Bánh mỳ pate trứng',
    englishTitle: 'Crisp Hanoi baguette with pate & egg',
    servingSizeLabel: '1 baguette (~210g)',
    calories: 490,
    protein: 19.2,
    carbs: 54.0,
    fat: 21.5,
    fiber: 2.8,
    sodium: 980,
    satietyTag: 'Classic Morning Baguette',
    nutritionNote: 'Bánh mì nướng giòn với pate gan tự làm, trứng ốp la, dưa chuột và rau mùi.',
    modifiers: []
  },
  'place-11': {
    id: 'place-11',
    placeId: 'place-11',
    placeName: 'Cháo lòng Thuốc Bắc',
    dishName: 'Cháo lòng & dồi sụn (1 bát)',
    vietnameseTitle: 'Cháo lòng',
    englishTitle: 'Hanoi pork offal & blood sausage congee',
    servingSizeLabel: '1 hot bowl (~460g)',
    calories: 430,
    protein: 24.0,
    carbs: 46.5,
    fat: 16.0,
    fiber: 1.4,
    sodium: 1340,
    satietyTag: 'Warm Savory Congee & Herbs',
    nutritionNote: 'Cháo gạo dẻo ninh nước luộc lòng ăn kèm dồi rán, gan, dạ dày giòn, hành lá và hạt tiêu.',
    modifiers: []
  },
  'place-12': {
    id: 'place-12',
    placeId: 'place-12',
    placeName: 'King Roti',
    dishName: 'Bánh Roti Cà phê bơ (1 chiếc)',
    vietnameseTitle: 'Bánh Roti cà phê',
    englishTitle: 'Warm coffee-crusted butter bun',
    servingSizeLabel: '1 baked bun (~115g)',
    calories: 365,
    protein: 7.4,
    carbs: 44.5,
    fat: 17.6,
    fiber: 1.5,
    sodium: 310,
    satietyTag: 'Freshly Baked Coffee Brioche',
    nutritionNote: 'Vỏ bánh phủ kem cà phê nướng giòn thơm, nhân bơ mặn tan chảy bên trong.',
    modifiers: []
  },
  'place-13': {
    id: 'place-13',
    placeId: 'place-13',
    placeName: 'Nôm nem tai Thắng Béo',
    dishName: 'Nộm nem tai thính gạo (1 đĩa)',
    vietnameseTitle: 'Nộm nem tai',
    englishTitle: 'Roasted rice-powder pork ear salad',
    servingSizeLabel: '1 street plate (~260g)',
    calories: 340,
    protein: 18.5,
    carbs: 26.0,
    fat: 17.8,
    fiber: 4.1,
    sodium: 1120,
    satietyTag: 'Crunchy Herb & Pork Ear Salad',
    nutritionNote: 'Tai lợn thái mỏng trộn thính gạo thơm, lá sung, rau kinh giới và nước mắm chua ngọt.',
    modifiers: []
  },
  'place-14': {
    id: 'place-14',
    placeId: 'place-14',
    placeName: 'Quán Ngan Trăm Món Yến Phương',
    dishName: 'Ngan cháy tỏi & Bún miến ngan (1 phần)',
    vietnameseTitle: 'Ngan cháy tỏi Yến Phương',
    englishTitle: 'Garlic fried Muscovy duck & bamboo shoot vermicelli',
    servingSizeLabel: '1 standard serving (~480g)',
    calories: 560,
    protein: 34.5,
    carbs: 48.0,
    fat: 24.5,
    fiber: 2.8,
    sodium: 1540,
    satietyTag: 'Garlic-Seared Duck & Bamboo Shoot Soup',
    nutritionNote: 'Ngan cháy tỏi thơm giòn ăn kèm canh măng tiết, bún rối và nước chấm xì dầu tỏi ớt.',
    modifiers: []
  },
  'place-16': {
    id: 'place-16',
    placeId: 'place-16',
    placeName: 'Bún đậu An An',
    dishName: 'Mẹt bún đậu thập cẩm (1 mẹt)',
    vietnameseTitle: 'Bún đậu mắm tôm',
    englishTitle: 'Vermicelli, crispy tofu, pork & chả cốm',
    servingSizeLabel: '1 full platter (~610g)',
    calories: 780,
    protein: 34.5,
    carbs: 78.0,
    fat: 36.2,
    fiber: 4.8,
    sodium: 2150,
    satietyTag: 'Full Old Quarter Bun Dau Platter',
    nutritionNote: 'Bún lá, đậu rán giòn, thịt chân giò luộc, chả cốm, dồi sụn và rau kinh giới.',
    modifiers: []
  },
  'place-17': {
    id: 'place-17',
    placeId: 'place-17',
    placeName: 'Bún Riêu Cô Hoàn',
    dishName: 'Bún riêu cua sườn sụn bò (1 bát)',
    vietnameseTitle: 'Bún riêu cua',
    englishTitle: 'Freshwater crab noodle soup with beef & tofu',
    servingSizeLabel: '1 full bowl (~560g)',
    calories: 515,
    protein: 27.6,
    carbs: 58.5,
    fat: 18.4,
    fiber: 3.6,
    sodium: 1680,
    satietyTag: 'Tangy Crab Broth & Lean Beef',
    nutritionNote: 'Gạch cua đồng chưng thơm, cà chua, đậu rán, giò tai, thịt bò chần và rau sống.',
    modifiers: []
  },
  'place-18': {
    id: 'place-18',
    placeId: 'place-18',
    placeName: 'Xôi chè bà Thìn',
    dishName: 'Xôi vò chè hoa cau / Bà cốt (1 bát)',
    vietnameseTitle: 'Xôi chè bà Thìn',
    englishTitle: 'Mung-bean sticky rice with sweet tapioca soup',
    servingSizeLabel: '1 traditional bowl (~240g)',
    calories: 325,
    protein: 7.2,
    carbs: 62.5,
    fat: 5.4,
    fiber: 2.9,
    sodium: 140,
    satietyTag: 'Heritage Light Dessert (1930s)',
    nutritionNote: 'Xôi vò đậu xanh tơi mềm kết hợp chè hoa cau hoặc chè bà cốt gừng ấm.',
    modifiers: []
  },
  'place-19': {
    id: 'place-19',
    placeId: 'place-19',
    placeName: 'Cháo Sườn Bà Lợi Còng',
    dishName: 'Cháo sườn quẩy ruốc (1 bát)',
    vietnameseTitle: 'Cháo sườn quẩy ruốc',
    englishTitle: 'Silky pork-rib rice flour porridge',
    servingSizeLabel: '1 bowl + crispy quẩy (~380g)',
    calories: 410,
    protein: 16.8,
    carbs: 54.0,
    fat: 14.2,
    fiber: 1.1,
    sodium: 1090,
    satietyTag: 'Comfort Rice-Flour Porridge',
    nutritionNote: 'Bột gạo tẻ quấy mịn ninh nước sườn non, phủ ruốc thịt lợn và quẩy giòn cắt nhỏ.',
    modifiers: []
  },
  'place-20': {
    id: 'place-20',
    placeId: 'place-20',
    placeName: 'Bún Chả Que Tre Huyền Anh',
    dishName: 'Bún chả que tre (1 suất)',
    vietnameseTitle: 'Bún chả que tre',
    englishTitle: 'Bamboo-skewer charcoal pork & vermicelli',
    servingSizeLabel: '1 full serving (~620g)',
    calories: 695,
    protein: 32.0,
    carbs: 74.5,
    fat: 29.5,
    fiber: 3.8,
    sodium: 1790,
    satietyTag: 'Smoky Bamboo-Grilled Pork',
    nutritionNote: 'Thịt ba chỉ & chả băm kẹp que tre nướng thơm, bún rối, nộm đu đủ cà rốt và rau thơm.',
    modifiers: []
  },
  'place-21': {
    id: 'place-21',
    placeId: 'place-21',
    placeName: 'Nhà hàng Red Chilli',
    dishName: 'Butter Chicken & Garlic Naan (1 phần)',
    vietnameseTitle: 'Cà ri gà bơ & Bánh mì Naan tỏi',
    englishTitle: 'Creamy Indian Butter Chicken with charred garlic naan',
    servingSizeLabel: '1 standard platter (~430g)',
    calories: 685,
    protein: 34.0,
    carbs: 66.0,
    fat: 31.5,
    fiber: 4.5,
    sodium: 1420,
    satietyTag: 'Spiced Tandoori & Creamy Curry',
    nutritionNote: 'Gà nướng tandoori sốt cà chua kem bơ Ấn Độ ăn kèm bánh naan nướng bơ tỏi và cơm basmati.',
    modifiers: []
  },
  'place-22': {
    id: 'place-22',
    placeId: 'place-22',
    placeName: 'Cửa hàng bánh gối Lý Quốc Sư',
    dishName: 'Bánh gối Lý Quốc Sư (2 chiếc)',
    vietnameseTitle: 'Bánh gối & Bánh rán mặn',
    englishTitle: 'Crispy pork & glass-noodle pillow dumplings',
    servingSizeLabel: '2 bánh gối + nước chấm',
    calories: 465,
    protein: 14.5,
    carbs: 48.2,
    fat: 23.8,
    fiber: 2.5,
    sodium: 890,
    satietyTag: 'Crispy Golden Street Snack',
    nutritionNote: 'Vỏ bột mì chiên giòn nhân thịt băm, miến, mộc nhĩ, trứng cút ăn kèm rau sống và nước chấm chua ngọt.',
    modifiers: []
  },
  'place-23': {
    id: 'place-23',
    placeId: 'place-23',
    placeName: 'Every Half Coffee Roasters - Bưu Điện Hà Nội',
    dishName: 'Cà phê sữa & Pour-Over (1 ly)',
    vietnameseTitle: 'Cà phê sữa Specialty',
    englishTitle: 'Single-origin pour-over & milk coffee',
    servingSizeLabel: '1 cup (240ml)',
    calories: 145,
    protein: 3.2,
    carbs: 18.5,
    fat: 6.4,
    fiber: 0,
    sodium: 55,
    satietyTag: 'Light Specialty Roast',
    nutritionNote: 'Cà phê hạt rang xay specialty pha cùng sữa đặc hoặc sữa tươi thanh trùng.',
    modifiers: []
  },
  'place-24': {
    id: 'place-24',
    placeId: 'place-24',
    placeName: 'Cafe Phố Cổ',
    dishName: 'Cà phê trứng Phố Cổ (1 ly)',
    vietnameseTitle: 'Cà phê trứng Phố Cổ',
    englishTitle: 'Old Quarter whipped egg coffee',
    servingSizeLabel: '1 traditional glass',
    calories: 232,
    protein: 5.4,
    carbs: 21.0,
    fat: 14.2,
    fiber: 0,
    sodium: 70,
    satietyTag: 'Classic Whipped Yolk Coffee',
    nutritionNote: 'Lòng đỏ trứng gà đánh bông mịn với đường, sữa đặc phủ lên cốt cà phê phin đậm đà.',
    modifiers: []
  },
  'place-25': {
    id: 'place-25',
    placeId: 'place-25',
    placeName: 'The Rhythms Restaurant',
    dishName: 'Wagyu Steak & Pan-Seared Black Cod (1 phần)',
    vietnameseTitle: 'Bít tết Wagyu & Cá tuyết áp chảo',
    englishTitle: 'Fine-dining Wagyu striploin & miso glazed black cod',
    servingSizeLabel: '1 main course (~410g)',
    calories: 720,
    protein: 46.0,
    carbs: 34.0,
    fat: 44.0,
    fiber: 4.2,
    sodium: 1180,
    satietyTag: 'Rooftop Fine Dining Overlooking Hoan Kiem Lake',
    nutritionNote: 'Thịt bò Wagyu nướng vừa ăn kèm khoai nghiền truffle, măng tây hoặc cá tuyết áp chảo.',
    modifiers: []
  },
  'place-26': {
    id: 'place-26',
    placeId: 'place-26',
    placeName: 'Ốc Nóng Hà Trang',
    dishName: 'Ốc mít luộc & Ngao hấp sả dứa (1 suất)',
    vietnameseTitle: 'Ốc luộc lá chanh & Ngao hấp',
    englishTitle: 'Boiled sea snails with ginger-lemongrass dipping sauce',
    servingSizeLabel: '1 bowl of snails + dipping sauce (~380g)',
    calories: 310,
    protein: 28.0,
    carbs: 24.0,
    fat: 11.0,
    fiber: 2.1,
    sodium: 1620,
    satietyTag: 'Lean Protein Street Snail Bowl',
    nutritionNote: 'Ốc mít, ốc vặn luộc sả lá chanh ăn kèm sung muối, ngao hấp dứa và nước mắm gừng ớt quất.',
    modifiers: []
  },
  'place-27': {
    id: 'place-27',
    placeId: 'place-27',
    placeName: 'Bánh trôi tàu Phạm Bằng',
    dishName: 'Bánh trôi tàu gừng & Chí mà phù (1 bát)',
    vietnameseTitle: 'Bánh trôi tàu & Chí mà phù',
    englishTitle: 'Warm ginger glutinous rice dumplings & black sesame soup',
    servingSizeLabel: '1 warm bowl (2 dumplings ~260g)',
    calories: 345,
    protein: 7.5,
    carbs: 66.0,
    fat: 6.2,
    fiber: 2.8,
    sodium: 95,
    satietyTag: 'Warm Heritage Winter Sweet Soup',
    nutritionNote: 'Hai viên bánh nhân đậu xanh & vừng đen dẻo thơm trong nước đường mật gừng nóng rắc lạc vừng.',
    modifiers: []
  },
  'place-28': {
    id: 'place-28',
    placeId: 'place-28',
    placeName: 'Cửa Hàng Xôi - Chè Lê Thịnh',
    dishName: 'Xôi vò chè hoa cau & Xôi cốm (1 phần)',
    vietnameseTitle: 'Xôi vò chè hoa cau & Xôi cốm',
    englishTitle: 'Mung-bean sticky rice & green rice flake sweet soup',
    servingSizeLabel: '1 traditional serving (~270g)',
    calories: 380,
    protein: 8.4,
    carbs: 68.0,
    fat: 8.2,
    fiber: 3.1,
    sodium: 165,
    satietyTag: 'Classic Hanoi Sticky Rice & Sweet Soup',
    nutritionNote: 'Xôi cốm sen dừa hoặc xôi vò tơi hạt kết hợp chè bà cốt, chè đỗ đen thanh nhẹ.',
    modifiers: []
  },
  'place-29': {
    id: 'place-29',
    placeId: 'place-29',
    placeName: 'Tiệm Chay Lá - Vegetarian Cuisine',
    dishName: 'Cơm chay & Món Việt thuần chay (1 suất)',
    vietnameseTitle: 'Cơm chay & Món Việt thuần chay',
    englishTitle: 'Vietnamese home-cooked vegan platter',
    servingSizeLabel: '1 vegan home platter (~420g)',
    calories: 430,
    protein: 18.5,
    carbs: 62.0,
    fat: 11.2,
    fiber: 8.4,
    sodium: 680,
    satietyTag: 'Plant-Based Home-Cooked Balance',
    nutritionNote: 'Đậu phụ sốt thảo mộc, rau củ theo mùa, nấm xào sả ớt và cơm gạo dẻo thuần chay.',
    modifiers: []
  },
  'place-30': {
    id: 'place-30',
    placeId: 'place-30',
    placeName: 'Halal Food Station',
    dishName: 'Phở Bò Halal & Cơm Gà Halal (1 bát)',
    vietnameseTitle: 'Phở Bò Halal đặc biệt',
    englishTitle: 'Certified Halal Vietnamese Beef Pho & Chicken Rice',
    servingSizeLabel: '1 full Halal bowl (~520g)',
    calories: 460,
    protein: 28.0,
    carbs: 58.0,
    fat: 12.0,
    fiber: 2.4,
    sodium: 1120,
    satietyTag: 'High-Protein Certified Halal Vietnamese',
    nutritionNote: 'Nước dùng xương bò hầm 12 giờ cùng thịt bò Halal thái mỏng, bánh phở tươi và rau thơm.',
    modifiers: []
  },
  'place-31': {
    id: 'place-31',
    placeId: 'place-31',
    placeName: 'Kachi Kitchen',
    dishName: 'Chicken Biryani, Masala & Món Halal (1 phần)',
    vietnameseTitle: 'Chicken Biryani & Masala Halal',
    englishTitle: 'Spiced Halal Basmati Biryani & Tandoori Grill',
    servingSizeLabel: '1 generous platter (~460g)',
    calories: 640,
    protein: 34.0,
    carbs: 72.0,
    fat: 22.0,
    fiber: 4.5,
    sodium: 1090,
    satietyTag: 'Hearty Spiced Halal Protein Platter',
    nutritionNote: 'Cơm Basmati nấu nghệ tây cùng gà nướng tandoori và sốt masala gia vị Ấn - Việt Halal.',
    modifiers: []
  }
};

export const ALL_VDD_DISH_PROFILES: DishMacroProfile[] = [
  CANONICAL_DISH_MACROS['place-1'],
  CANONICAL_DISH_MACROS['place-2'],
  CANONICAL_DISH_MACROS['place-3'],
  CANONICAL_DISH_MACROS['place-4'],
  CANONICAL_DISH_MACROS['place-4-nem-cua-be'],
  CANONICAL_DISH_MACROS['place-5'],
  CANONICAL_DISH_MACROS['place-6']
];

export function getPlaceMacroProfiles(place: Place): DishMacroProfile[] {
  if (
    place.simpleMacros &&
    typeof place.simpleMacros.calories === 'number' &&
    place.simpleMacros.calories > 0
  ) {
    return [getPlaceMacroProfile(place)];
  }

  if (place.isPlaceholder) {
    return [];
  }

  const matchedEmbed = matchUploadedPlaceEmbed(place);
  const canonicalPlaceId = CANONICAL_DISH_MACROS[place.id]
    ? place.id
    : matchedEmbed?.id;

  if (canonicalPlaceId === 'place-4') {
    return [
      {
        ...CANONICAL_DISH_MACROS['place-4'],
        placeId: place.id,
        placeName: place.name
      },
      {
        ...CANONICAL_DISH_MACROS['place-4-nem-cua-be'],
        placeId: place.id,
        placeName: place.name
      }
    ];
  }

  if (canonicalPlaceId && CANONICAL_DISH_MACROS[canonicalPlaceId]) {
    return [
      {
        ...CANONICAL_DISH_MACROS[canonicalPlaceId],
        placeId: place.id,
        placeName: place.name
      }
    ];
  }

  return [getPlaceMacroProfile(place)];
}

export function getPlaceMacroProfile(
  place: Place,
  preferredProfileId?: string
): DishMacroProfile {
  if (preferredProfileId && CANONICAL_DISH_MACROS[preferredProfileId]) {
    return {
      ...CANONICAL_DISH_MACROS[preferredProfileId],
      placeId: place.id,
      placeName: place.name
    };
  }

  if (
    place.simpleMacros &&
    typeof place.simpleMacros.calories === 'number' &&
    place.simpleMacros.calories > 0
  ) {
    const calories = Number(place.simpleMacros.calories) || 0;
    const protein = Number(place.simpleMacros.protein) || 0;
    const carbs = Number(place.simpleMacros.carbs) || 0;
    const fat = Number(place.simpleMacros.fat) || 0;
    const dishTitle =
      place.simpleMacros.dishName?.trim() ||
      place.featuredDish ||
      place.vietnameseDish ||
      'House Dish';

    return {
      id: place.id,
      placeId: place.id,
      placeName: place.name,
      dishName: dishTitle,
      vietnameseTitle: dishTitle,
      servingSizeLabel: '1 standard serving',
      calories,
      protein,
      carbs,
      fat,
      fiber: 0,
      sodium: 0,
      satietyTag: 'Simple Macro Entry',
      nutritionNote: '',
      modifiers: []
    };
  }

  if (CANONICAL_DISH_MACROS[place.id]) {
    return {
      ...CANONICAL_DISH_MACROS[place.id],
      placeName: place.name
    };
  }

  if (SPECIALTY_PLACE_MACROS[place.id]) {
    return {
      ...SPECIALTY_PLACE_MACROS[place.id],
      placeName: place.name
    };
  }

  const matchedEmbed = matchUploadedPlaceEmbed(place);
  if (matchedEmbed && CANONICAL_DISH_MACROS[matchedEmbed.id]) {
    return {
      ...CANONICAL_DISH_MACROS[matchedEmbed.id],
      placeId: place.id,
      placeName: place.name
    };
  }

  const dishLower = (place.featuredDish || place.vietnameseDish || place.name).toLowerCase();
  if (dishLower.includes('nem cua bể') || dishLower.includes('crab spring roll')) {
    return {
      ...CANONICAL_DISH_MACROS['place-4-nem-cua-be'],
      placeId: place.id,
      placeName: place.name
    };
  }

  if (dishLower.includes('bún chả') || dishLower.includes('bun cha')) {
    return {
      ...CANONICAL_DISH_MACROS['place-4'],
      id: place.id,
      placeId: place.id,
      placeName: place.name,
      dishName: place.featuredDish || place.vietnameseDish || 'Bún chả'
    };
  }

  const isBeverage =
    dishLower.includes('cà phê') ||
    dishLower.includes('cafe') ||
    dishLower.includes('trà') ||
    place.cuisines.some((c) => c.toLowerCase().includes('cafe'));

  if (isBeverage) {
    return {
      ...CANONICAL_DISH_MACROS['place-1'],
      id: place.id,
      placeId: place.id,
      placeName: place.name,
      dishName: place.featuredDish || place.vietnameseDish
    };
  }

  return {
    ...CANONICAL_DISH_MACROS['place-2'],
    id: place.id,
    placeId: place.id,
    placeName: place.name,
    dishName: place.featuredDish || place.vietnameseDish
  };
}

export function resolveEntryMacroProfile(
  entry: MacroLogEntry,
  places: Place[]
): DishMacroProfile {
  const place = places.find((p) => p.id === entry.placeId);
  if (entry.profileId && CANONICAL_DISH_MACROS[entry.profileId]) {
    return {
      ...CANONICAL_DISH_MACROS[entry.profileId],
      placeId: entry.placeId,
      placeName: place?.name || entry.placeName
    };
  }

  const dishLower = (entry.dishName || '').toLowerCase();
  if (
    dishLower.includes('bún nem cua bể') ||
    dishLower.includes('crab spring roll') ||
    dishLower.includes('sff-113017')
  ) {
    return {
      ...CANONICAL_DISH_MACROS['place-4-nem-cua-be'],
      placeId: entry.placeId,
      placeName: place?.name || entry.placeName
    };
  }

  if (place) {
    return getPlaceMacroProfile(place);
  }

  return CANONICAL_DISH_MACROS[entry.placeId] || CANONICAL_DISH_MACROS['place-2'];
}

function roundToOneDecimal(val: number): number {
  return Number(val.toFixed(1));
}

export function computeEntryMacros(
  profile: DishMacroProfile,
  portion: PortionMultiplier,
  selectedModifierIds: string[]
): MacroTotals {
  const activeModifiers = profile.modifiers.filter((m) => selectedModifierIds.includes(m.id));

  const modCalories = activeModifiers.reduce((sum, m) => sum + m.caloriesDelta, 0);
  const modProtein = activeModifiers.reduce((sum, m) => sum + m.proteinDelta, 0);
  const modCarbs = activeModifiers.reduce((sum, m) => sum + m.carbsDelta, 0);
  const modFat = activeModifiers.reduce((sum, m) => sum + m.fatDelta, 0);
  const modFiber = activeModifiers.reduce((sum, m) => sum + (m.fiberDelta ?? 0), 0);
  const modSodium = activeModifiers.reduce((sum, m) => sum + m.sodiumDelta, 0);

  const calories = Math.max(20, roundToOneDecimal(profile.calories * portion + modCalories));
  const protein = Math.max(0, roundToOneDecimal(profile.protein * portion + modProtein));
  const carbs = Math.max(0, roundToOneDecimal(profile.carbs * portion + modCarbs));
  const fat = Math.max(0, roundToOneDecimal(profile.fat * portion + modFat));
  const fiber = Math.max(0, roundToOneDecimal(profile.fiber * portion + modFiber));
  const sodium = Math.max(0, roundToOneDecimal(profile.sodium * portion + modSodium));

  const macroKcalSum = protein * 4 + carbs * 4 + fat * 9;
  const proteinPct = macroKcalSum > 0 ? Math.round(((protein * 4) / macroKcalSum) * 100) : 0;
  const carbsPct = macroKcalSum > 0 ? Math.round(((carbs * 4) / macroKcalSum) * 100) : 0;
  const fatPct = macroKcalSum > 0 ? Math.max(0, 100 - proteinPct - carbsPct) : 0;

  return {
    calories,
    protein,
    carbs,
    fat,
    fiber,
    sodium,
    proteinPct,
    carbsPct,
    fatPct
  };
}

export function calculateDailyMacroTotals(
  entries: MacroLogEntry[],
  places: Place[]
): MacroTotals {
  if (!entries || entries.length === 0) {
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sodium: 0,
      proteinPct: 0,
      carbsPct: 0,
      fatPct: 0
    };
  }

  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;
  let sodium = 0;

  for (const entry of entries) {
    const profile = resolveEntryMacroProfile(entry, places);
    const itemMacros = computeEntryMacros(profile, entry.portion, entry.selectedModifierIds);
    calories += itemMacros.calories;
    protein += itemMacros.protein;
    carbs += itemMacros.carbs;
    fat += itemMacros.fat;
    fiber += itemMacros.fiber;
    sodium += itemMacros.sodium;
  }

  calories = roundToOneDecimal(calories);
  protein = roundToOneDecimal(protein);
  carbs = roundToOneDecimal(carbs);
  fat = roundToOneDecimal(fat);
  fiber = roundToOneDecimal(fiber);
  sodium = roundToOneDecimal(sodium);

  const macroKcalSum = protein * 4 + carbs * 4 + fat * 9;
  const proteinPct = macroKcalSum > 0 ? Math.round(((protein * 4) / macroKcalSum) * 100) : 0;
  const carbsPct = macroKcalSum > 0 ? Math.round(((carbs * 4) / macroKcalSum) * 100) : 0;
  const fatPct = macroKcalSum > 0 ? Math.max(0, 100 - proteinPct - carbsPct) : 0;

  return {
    calories,
    protein,
    carbs,
    fat,
    fiber,
    sodium,
    proteinPct,
    carbsPct,
    fatPct
  };
}

export function calculateGoalProgress(value: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / target) * 100)));
}

export interface CrawlTrayChartItem {
  id: string;
  placeId: string;
  profileId?: string;
  vddCode?: string;
  chartKey: string;
  shortName: string;
  placeName: string;
  dishName: string;
  mealSlot: string;
  portion: PortionMultiplier;
  modifierLabels: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  proteinKcal: number;
  carbsKcal: number;
  fatKcal: number;
}

export function buildCrawlTrayChartData(
  entries: MacroLogEntry[],
  places: Place[]
): CrawlTrayChartItem[] {
  if (!entries || entries.length === 0) {
    return [];
  }

  return entries.map((entry, idx) => {
    const profile = resolveEntryMacroProfile(entry, places);
    const macros = computeEntryMacros(profile, entry.portion, entry.selectedModifierIds);

    const activeModLabels = profile.modifiers
      .filter((m) => entry.selectedModifierIds.includes(m.id))
      .map((m) => m.label);

    const baseTitle =
      profile.vietnameseTitle ||
      (entry.placeName || profile.placeName)
        .split(' - ')[0]
        .replace(/^Phở Gia Truyền\s+/i, 'Phở ')
        .replace(/^Long Vi Dung\s+/i, '')
        .trim();
    const conciseBase =
      baseTitle.length > 13 ? `${baseTitle.slice(0, 12).trim()}…` : baseTitle;
    const portionSuffix = entry.portion !== 1 ? ` (${entry.portion}x)` : '';
    const shortName = `${conciseBase}${portionSuffix}`;

    return {
      id: entry.id,
      placeId: entry.placeId,
      profileId: profile.id || entry.profileId,
      vddCode: profile.vddCode,
      chartKey: `#${idx + 1} ${conciseBase}`,
      shortName,
      placeName: entry.placeName || profile.placeName,
      dishName: entry.dishName || profile.dishName,
      mealSlot: entry.mealSlot,
      portion: entry.portion,
      modifierLabels: activeModLabels,
      calories: macros.calories,
      protein: macros.protein,
      carbs: macros.carbs,
      fat: macros.fat,
      fiber: macros.fiber,
      sodium: macros.sodium,
      proteinKcal: roundToOneDecimal(macros.protein * 4),
      carbsKcal: roundToOneDecimal(macros.carbs * 4),
      fatKcal: roundToOneDecimal(macros.fat * 9)
    };
  });
}

export interface SimpleDishMacroSummary {
  id: string;
  placeId: string;
  placeName: string;
  dishName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function getSimpleDishMacrosForPlace(place: Place): SimpleDishMacroSummary[] {
  if (place.isPlaceholder) {
    if (
      place.simpleMacros &&
      typeof place.simpleMacros.calories === 'number' &&
      place.simpleMacros.calories > 0
    ) {
      return [
        {
          id: place.id,
          placeId: place.id,
          placeName: place.name || `Slot #${place.pinNumber}`,
          dishName: place.simpleMacros.dishName || place.featuredDish || 'Dish',
          calories: Math.round(place.simpleMacros.calories),
          protein: Number((place.simpleMacros.protein ?? 0).toFixed(1)),
          carbs: Number((place.simpleMacros.carbs ?? 0).toFixed(1)),
          fat: Number((place.simpleMacros.fat ?? 0).toFixed(1))
        }
      ];
    }
    return [];
  }

  if (
    place.simpleMacros &&
    typeof place.simpleMacros.calories === 'number' &&
    place.simpleMacros.calories > 0
  ) {
    return [
      {
        id: place.id,
        placeId: place.id,
        placeName: place.name,
        dishName: place.simpleMacros.dishName || place.featuredDish || place.vietnameseDish,
        calories: Math.round(place.simpleMacros.calories),
        protein: Number((place.simpleMacros.protein ?? 0).toFixed(1)),
        carbs: Number((place.simpleMacros.carbs ?? 0).toFixed(1)),
        fat: Number((place.simpleMacros.fat ?? 0).toFixed(1))
      }
    ];
  }

  return getPlaceMacroProfiles(place).map((prof) => ({
    id: prof.id || place.id,
    placeId: place.id,
    placeName: place.name,
    dishName: prof.vietnameseTitle || prof.dishName,
    calories: Math.round(prof.calories),
    protein: Number(prof.protein.toFixed(1)),
    carbs: Number(prof.carbs.toFixed(1)),
    fat: Number(prof.fat.toFixed(1))
  }));
}

export function formatRelativeTime(timestampMs?: number, fallback: string = 'Just now'): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) {
    return fallback;
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString();
}

/**
 * Extracts only the clean dish / food name from strings that include English
 * parenthetical translations or VDD nutrition codes (e.g. "(Egg coffee • VDD SFF-113060)").
 */
export function extractCleanFoodName(dishText?: string | null): string {
  if (!dishText) return '';
  const strippedParens = dishText.replace(/\s*\([^)]*\)/g, '');
  const strippedVdd = strippedParens.replace(/\s*[•·-]\s*VDD\b.*$/i, '');
  return strippedVdd.replace(/\s{2,}/g, ' ').trim();
}

export const BASE_SIGNATURE_DISHES: Array<{ label: string; val: string }> = [
  { label: 'Phở', val: 'Phở' },
  { label: 'Bún chả', val: 'Bún chả' },
  { label: 'Nem cua bể', val: 'Nem cua bể' },
  { label: 'Bánh mì', val: 'Bánh mì' },
  { label: 'Cà phê trứng', val: 'Cà phê trứng' },
  { label: 'Chả cá', val: 'Chả cá' },
  { label: 'Nộm', val: 'Nộm' }
];

const SEEDED_DISH_ALIASES = new Set([
  'egg coffee',
  'phở bò tái',
  'chả cá lã vọng',
  'bún nem cua bể',
  'bún chả & bún nem cua bể',
  'bánh mì thập cẩm',
  'nộm bò khô'
]);

/**
 * Automatically derives the Signature Dish filter options from live places,
 * preserving canonical Hanoi dishes while dynamically appending any newly added dishes.
 */
export function deriveSignatureDishOptions(
  places: Place[]
): Array<{ label: string; val: string }> {
  const options: Array<{ label: string; val: string }> = [...BASE_SIGNATURE_DISHES];
  const seenLower = new Set(options.map((o) => o.val.toLowerCase()));

  const tryAdd = (raw?: string | null) => {
    const clean = extractCleanFoodName(raw);
    if (!clean) return;
    const lower = clean.toLowerCase();
    if (seenLower.has(lower) || SEEDED_DISH_ALIASES.has(lower) || lower === 'hoàn kiếm specialty') {
      return;
    }
    seenLower.add(lower);
    const label = clean.charAt(0).toLocaleUpperCase('vi-VN') + clean.slice(1);
    options.push({ label, val: clean });
  };

  for (const place of places) {
    if (place.isPlaceholder) continue;
    const tags = place.dishes || place.filters?.dishes || [];
    for (const tag of tags) {
      tryAdd(tag);
    }
    tryAdd(place.featuredDish || place.vietnameseDish);
  }

  return options;
}

/**
 * Selects a random active (non-placeholder) place, avoiding excludePlaceId when multiple active places exist.
 */
export function pickRandomActivePlace(
  places: Place[],
  excludePlaceId?: string,
  rng: () => number = Math.random
): Place | null {
  const active = places.filter((p) => !p.isPlaceholder && p.name.trim().length > 0);
  if (active.length === 0) return null;

  const pool =
    excludePlaceId && active.length > 1
      ? active.filter((p) => p.id !== excludePlaceId)
      : active;

  const candidates = pool.length > 0 ? pool : active;
  const rawRand = rng();
  const safeRand = Number.isFinite(rawRand) ? Math.min(0.999999, Math.max(0, rawRand)) : 0;
  const idx = Math.floor(safeRand * candidates.length);
  return candidates[idx] || candidates[0];
}

export interface AlphabeticalPlaceGroup {
  letter: string;
  places: Place[];
}

/**
 * Normalizes a Vietnamese/Latin leading character into an A-Z directory index bucket ('#' for digits/slots).
 */
export function normalizeLetterBucket(name?: string | null): string {
  const trimmed = (name || '').trim();
  if (!trimmed) return '#';
  const firstChar = trimmed.charAt(0);
  const folded = firstChar
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return /^[A-Z]$/.test(folded) ? folded : '#';
}

/**
 * Groups places alphabetically (A–Z) for the A–Z Directory layout, placing open slots under '#'.
 */
export function groupPlacesAlphabetically(places: Place[]): AlphabeticalPlaceGroup[] {
  const buckets = new Map<string, Place[]>();

  for (const place of places) {
    const key = place.isPlaceholder ? '#' : normalizeLetterBucket(place.name);
    const list = buckets.get(key) || [];
    list.push(place);
    buckets.set(key, list);
  }

  const letters = Array.from(buckets.keys()).sort((a, b) => {
    if (a === '#') return 1;
    if (b === '#') return -1;
    return a.localeCompare(b, 'vi');
  });

  return letters.map((letter) => ({
    letter,
    places: (buckets.get(letter) || []).toSorted((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'vi', { sensitivity: 'base' })
    )
  }));
}

/**
 * Searches active spots across name, dish, zone, address, and cuisine for the Command Palette (Cmd+K).
 */
export function searchCommandPaletteSpots(
  places: Place[],
  query: string,
  maxResults = 8
): Place[] {
  const active = places.filter((p) => !p.isPlaceholder && p.name.trim().length > 0);
  const q = query.trim().toLowerCase();
  if (!q) {
    return active
      .toSorted((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount)
      .slice(0, maxResults);
  }

  const normalizedQuery = q
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const scored: Array<{ place: Place; score: number }> = [];
  for (const place of active) {
    const name = place.name.toLowerCase();
    const dish = (place.featuredDish || place.vietnameseDish || '').toLowerCase();
    const zone = place.zone.toLowerCase();
    const addr = place.address.toLowerCase();
    const cuisines = place.cuisines.join(' ').toLowerCase();
    const haystack = `${name} ${dish} ${zone} ${addr} ${cuisines}`;
    const foldedHaystack = haystack
      .replace(/đ/g, 'd')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (!haystack.includes(q) && !foldedHaystack.includes(normalizedQuery)) {
      continue;
    }

    let score = 1;
    if (name.startsWith(q)) score += 6;
    else if (name.includes(q)) score += 4;
    if (dish.includes(q)) score += 3;
    if (zone.includes(q)) score += 2;
    scored.push({ place, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || b.place.rating - a.place.rating)
    .slice(0, maxResults)
    .map((entry) => entry.place);
}

export interface ZoneStripSummary {
  zone: Zone;
  spotCount: number;
  topPlace: Place;
  topRating: number;
}

export const FEATURED_STRIP_ZONES: Zone[] = [
  'Old Quarter',
  'Lake Area',
  'French Quarter',
  'Tạ Hiện',
  'Nhà Thờ'
];

export function getActiveZoneStripTargets(selectedZone: 'all' | Zone): Zone[] {
  if (selectedZone === 'all' || FEATURED_STRIP_ZONES.includes(selectedZone)) {
    return FEATURED_STRIP_ZONES;
  }
  return [...FEATURED_STRIP_ZONES, selectedZone];
}

/**
 * Builds showcase summaries for the Zone Accordion Strips band using real top-rated spots per zone.
 */
export function buildZoneStripSummaries(
  places: Place[],
  targetZones: Zone[] = FEATURED_STRIP_ZONES
): ZoneStripSummary[] {
  const summaries: ZoneStripSummary[] = [];

  for (const zone of targetZones) {
    const zonePlaces = places.filter(
      (p) => !p.isPlaceholder && p.zone === zone && p.name.trim().length > 0
    );
    if (zonePlaces.length === 0) continue;

    const sorted = zonePlaces.toSorted(
      (a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount
    );
    const topPlace = sorted[0];
    summaries.push({
      zone,
      spotCount: zonePlaces.length,
      topPlace,
      topRating: topPlace.rating
    });
  }

  return summaries;
}

