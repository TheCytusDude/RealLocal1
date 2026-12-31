import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveScrapedReviews,
  classifyReviewLanguage,
  computeReviewLanguageCounts,
  computeReviewTierCounts,
  inferZoneFromAddress,
  isAllowedImageUrl,
  isGenericZoneDefaultCoords,
  mergeScrapedDataIntoPlace,
  sanitizeScrapedGmapsPayload,
  ScrapedGmapsPlace,
  sortAndFilterReviews
} from './scraplingGmaps';
import { Place, Review } from '../types';

const baseOwnedPlace: Place = {
  id: 'place-7',
  pinNumber: 7,
  name: 'Bún Chả Hùng Lẩu',
  featuredDish: 'Bún chả',
  vietnameseDish: 'Bún chả',
  address: '6 Ngõ Trạm',
  zone: 'Old Quarter',
  avgRating: 4.5,
  rating: 4.5,
  reviewCount: 1,
  reviewsCount: 1,
  meals: ['Breakfast', 'Lunch'],
  cuisines: ['Vietnamese', 'Street Food'],
  dietary: [],
  dishes: ['Bún chả'],
  badges: [],
  coordinates: { x: 400, y: 270 },
  geoCoordinates: { lat: 21.0342, lng: 105.8505 }, // Old Quarter default
  topQuote: 'Authentic Bún chả',
  imageUrl: '/assets/placeholder-spot.jpg',
  imagePrompt: 'Bún Chả Hùng Lẩu',
  priceLevel: 1
};

test('inferZoneFromAddress detects Hoàn Kiếm sub-districts accurately', () => {
  assert.equal(inferZoneFromAddress('2 Tạ Hiện, Hoàn Kiếm', 21.0354, 105.8519), 'Tạ Hiện');
  assert.equal(inferZoneFromAddress('65 Lý Nam Đế, Hoàn Kiếm', 21.0345, 105.8454), 'Cửa Đông');
  assert.equal(inferZoneFromAddress('101 Lê Duẩn, Hoàn Kiếm', 21.0289, 105.8438), 'Cửa Nam');
  assert.equal(inferZoneFromAddress('47 Hàng Lược, Hoàn Kiếm', 21.0332, 105.8442), 'Phùng Hưng');
  assert.equal(inferZoneFromAddress('15D Hàng Cót, Hoàn Kiếm', 21.0384, 105.8472), 'Phùng Hưng');
  assert.equal(inferZoneFromAddress('52 P. Lý Quốc Sư, Hoàn Kiếm', 21.0293, 105.8492), 'Nhà Thờ');
  assert.equal(inferZoneFromAddress('34 P. Ấu Triệu, Hoàn Kiếm, Hà Nội', 21.0289, 105.8486), 'Nhà Thờ');
  assert.equal(inferZoneFromAddress('10 P. Lê Thạch, French Quarter, Hoàn Kiếm', 21.0271, 105.8541), 'French Quarter');
  assert.equal(inferZoneFromAddress('99 Phố Bát Đàn', 21.0336, 105.8465), 'Old Quarter');
});

test('isGenericZoneDefaultCoords detects zone presets vs real GPS pins', () => {
  assert.equal(isGenericZoneDefaultCoords(21.0342, 105.8505), true);
  assert.equal(isGenericZoneDefaultCoords(21.0308, 105.8458), false);
});

test('sanitizeScrapedGmapsPayload clamps coords and sanitizes gallery images and live reviews', () => {
  const sanitized = sanitizeScrapedGmapsPayload({
    scrapedName: 'Hùng Lẩu - Bún Chả',
    featuredDish: 'Bún chả',
    forceReplaceFromLink: true,
    address: '6 Ng. Trạm, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    lat: 21.0308364,
    lng: 105.8457744,
    rating: 4.4,
    reviewCount: 500,
    phone: '+84 345 881 288',
    openHours: '07:00–16:00',
    priceRange: '40.000–65.000 ₫',
    googleCategory: 'Nhà hàng',
    imageUrl: 'https://lh3.googleusercontent.com/grass-cs/sample=w640-h400-k-no',
    images: [
      'https://lh3.googleusercontent.com/grass-cs/sample=w640-h400-k-no',
      'javascript:alert(1)',
      'https://lh3.googleusercontent.com/p/img2=w800',
      'https://lh3.googleusercontent.com/p/img3=w800',
      'https://lh3.googleusercontent.com/p/img4=w800',
      'https://lh3.googleusercontent.com/p/img5=w800',
      'https://lh3.googleusercontent.com/p/img6=w800',
      'https://lh3.googleusercontent.com/p/img7=w800',
      'https://lh3.googleusercontent.com/p/img8=w800',
      'https://lh3.googleusercontent.com/p/img9=w800'
    ],
    recentReviews: [
      { authorName: 'Minh Anh', rating: 5, relativeTime: '2 ngày trước', comment: 'Nước chấm đậm đà.' },
      { authorName: '', rating: 5, relativeTime: '1 ngày trước', comment: 'Missing author skipped' },
      { authorName: 'Tuấn', rating: 7, relativeTime: '1 tuần trước', comment: 'Chả nướng thơm.' },
      { authorName: 'Lan', rating: 4, relativeTime: '2 tuần trước', comment: 'Rau sống sạch.' },
      { authorName: 'Hải', rating: 5, relativeTime: '1 tháng trước', comment: 'Quán đông buổi trưa.' },
      { authorName: 'Vy', rating: 5, relativeTime: '2 tháng trước', comment: 'Giá hợp lý.' },
      { authorName: 'Khách 6', rating: 3, relativeTime: '3 tháng trước', comment: 'Tạm ổn.' },
      { authorName: 'Khách 7', rating: 2, relativeTime: '4 tháng trước', comment: 'Hơi nguội.' },
      { authorName: 'Khách 8', rating: 4, relativeTime: '5 tháng trước', comment: 'Phục vụ nhanh.' },
      { authorName: 'Khách 9', rating: 1, relativeTime: '6 tháng trước', comment: 'Đợi hơi lâu.' },
      { authorName: 'Khách 10', rating: 5, relativeTime: '7 tháng trước', comment: 'Rất ngon.' },
      { authorName: 'Khách 11', rating: 5, relativeTime: '8 tháng trước', comment: 'Should be capped at 10.' }
    ],
    googleMapsUrl: 'https://www.google.com/maps/place/Hung+Lau/@21.0308,105.8458,17z'
  });

  assert.ok(sanitized);
  assert.equal(sanitized.lat, 21.0308);
  assert.equal(sanitized.lng, 105.8458);
  assert.equal(sanitized.rating, 4.4);
  assert.equal(sanitized.reviewCount, 500);
  assert.equal(sanitized.googleReviewsText, '500 bài viết');
  assert.equal(sanitized.phone, '+84 345 881 288');
  assert.equal(sanitized.featuredDish, 'Bún chả');
  assert.equal(sanitized.forceReplaceFromLink, true);
  assert.equal(sanitized.priceRange, '40.000–65.000 ₫');
  assert.equal(sanitized.images?.length, 8);
  assert.equal(sanitized.images?.some((u) => u.startsWith('javascript:')), false);
  assert.equal(sanitized.recentReviews?.length, 10);
  assert.equal(sanitized.recentReviews?.[1]?.rating, 5);

  // Out-of-bounds clamp check
  const clamped = sanitizeScrapedGmapsPayload({
    scrapedName: 'Outside Edge Spot',
    lat: 21.01,
    lng: 105.89
  });
  assert.ok(clamped);
  assert.equal(clamped.lat, 21.02);
  assert.equal(clamped.lng, 105.862);
  assert.equal(clamped.wasClamped, true);
});

test('mergeScrapedDataIntoPlace upgrades real-time metrics/gallery/reviews while keeping custom photo', () => {
  const scraped: ScrapedGmapsPlace = {
    id: 'place-7',
    scrapedName: 'Hùng Lẩu - Bún Chả',
    ownedName: 'Bún Chả Hùng Lẩu',
    address: '6 Ng. Trạm, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0308,
    lng: 105.8458,
    rating: 4.4,
    reviewCount: 500,
    googleReviewsText: '500 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '07:00–16:00',
    priceRange: '40.000–65.000 ₫',
    phone: '+84 345 881 288',
    imageUrl: 'https://lh3.googleusercontent.com/grass-cs/sample=w640-h400-k-no',
    images: [
      'https://lh3.googleusercontent.com/grass-cs/sample=w640-h400-k-no',
      'https://lh3.googleusercontent.com/p/photo2=w800'
    ],
    recentReviews: [
      {
        authorName: 'Hoàng Nam',
        role: 'Local resident',
        rating: 5,
        relativeTime: '3 ngày trước',
        comment: 'Chả nướng than hoa ngon.'
      }
    ],
    googleMapsUrl: 'https://www.google.com/maps/place/Hung+Lau/@21.0308,105.8458,17z'
  };

  const merged = mergeScrapedDataIntoPlace(baseOwnedPlace, scraped);
  assert.equal(merged.name, 'Bún Chả Hùng Lẩu');
  assert.equal(merged.featuredDish, 'Bún chả');
  assert.equal(merged.geoCoordinates.lat, 21.0308);
  assert.equal(merged.geoCoordinates.lng, 105.8458);
  assert.equal(merged.rating, 4.4);
  assert.equal(merged.reviewsCount, 500);
  assert.equal(merged.phone, '+84 345 881 288');
  assert.equal(merged.openHours, '07:00–16:00');
  assert.equal(merged.priceRange, '40.000–65.000 ₫');
  assert.equal(merged.googleCategory, 'Nhà hàng');
  assert.equal(merged.imageUrl, 'https://lh3.googleusercontent.com/grass-cs/sample=w640-h400-k-no');
  assert.equal(merged.images?.length, 2);
  assert.equal(merged.recentReviews?.[0]?.authorName, 'Hoàng Nam');

  // Higher existing reviewCount & fresher scraped count update test
  const staleExisting: Place = {
    ...baseOwnedPlace,
    reviewCount: 420,
    reviewsCount: 420,
    rating: 4.2,
    openHours: '08:00–15:00'
  };
  const updatedFresher = mergeScrapedDataIntoPlace(staleExisting, scraped);
  assert.equal(updatedFresher.rating, 4.4);
  assert.equal(updatedFresher.reviewCount, 500);
  assert.equal(updatedFresher.openHours, '07:00–16:00');

  // Custom uploaded photo must NOT be overwritten
  const withCustomPhoto: Place = {
    ...baseOwnedPlace,
    imageUrl: 'data:image/webp;base64,CUSTOM_PHOTO_BYTES',
    geoCoordinates: { lat: 21.0315, lng: 105.847 }
  };
  const preserved = mergeScrapedDataIntoPlace(withCustomPhoto, scraped);
  assert.equal(preserved.imageUrl, 'data:image/webp;base64,CUSTOM_PHOTO_BYTES');
  assert.equal(preserved.images?.[0], 'data:image/webp;base64,CUSTOM_PHOTO_BYTES');
  assert.equal(preserved.geoCoordinates.lat, 21.0315);

  // CID-verified Google Maps URL (!1s0x...) updates stale non-default coords
  const cidVerified = mergeScrapedDataIntoPlace(withCustomPhoto, {
    ...scraped,
    lat: 21.0335,
    lng: 105.8545,
    googleMapsUrl:
      'https://www.google.com/maps/place/Caf%C3%A9+Gi%E1%BA%A3ng/@21.0334664,105.854518,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abc0ee85335d:0xfca3408ac50e7363!8m2!3d21.0334664!4d105.854518'
  });
  assert.equal(cidVerified.geoCoordinates.lat, 21.0335);
  assert.equal(cidVerified.geoCoordinates.lng, 105.8545);
});

test('mergeScrapedDataIntoPlace replaces stale Bún riêu place-20 when forceReplaceFromLink is true', () => {
  const stalePlace20: Place = {
    ...baseOwnedPlace,
    id: 'place-20',
    pinNumber: 20,
    name: 'Bún riêu Huyền Anh',
    featuredDish: 'Bún riêu cua',
    vietnameseDish: 'Bún riêu cua',
    dishes: ['Bún riêu cua'],
    filters: {
      establishmentType: 'Street Stall',
      mealTypes: ['Breakfast', 'Lunch'],
      cuisines: ['Street Food'],
      dietary: [],
      dishes: ['Bún riêu cua'],
      badges: []
    },
    simpleMacros: { dishName: 'Bún riêu cua', protein: 20, carbs: 48, fat: 12, calories: 390 },
    address: '46 Ngô Quyền, Hoàn Kiếm',
    zone: 'French Quarter',
    geoCoordinates: { lat: 21.0235, lng: 105.8538 },
    rating: 4.3,
    reviewCount: 120,
    reviewsCount: 120,
    topQuote: 'Quán bún riêu nổi tiếng trên phố Ngô Quyền',
    embedMapUrl: 'https://maps.google.com/stale-embed'
  };

  const scrapedPlace20: ScrapedGmapsPlace = {
    id: 'place-20',
    pinNumber: 20,
    ownedName: 'Bún Chả Que Tre Huyền Anh',
    featuredDish: 'Bún chả que tre',
    forceReplaceFromLink: true,
    scrapedName: 'Bún Chả Que Tre Huyền Anh',
    address: '33 P. Hàng Giầy, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.035,
    lng: 105.8513,
    rating: 4.5,
    reviewCount: 1148,
    googleReviewsText: '1.148 bài viết',
    googleCategory: 'Nhà hàng châu Á',
    openHours: '08:00–22:00',
    priceRange: '1-100.000 ₫',
    priceLevel: 1,
    imageUrl: 'https://lh3.googleusercontent.com/p/photo1=w1000',
    images: [
      'https://lh3.googleusercontent.com/p/photo1=w1000',
      'https://lh3.googleusercontent.com/p/photo2=w1000',
      'https://lh3.googleusercontent.com/p/photo3=w1000'
    ],
    recentReviews: [
      {
        authorName: 'Đức Minh',
        role: 'Local resident',
        rating: 5,
        relativeTime: '5 ngày trước',
        comment: 'Bún chả kẹp que tre nướng than rất thơm.'
      }
    ],
    googleMapsUrl: 'https://www.google.com/maps/place/Bun+Cha+Que+Tre+Huyen+Anh/@21.035,105.8513,17z'
  };

  const replaced = mergeScrapedDataIntoPlace(stalePlace20, scrapedPlace20);
  assert.equal(replaced.name, 'Bún Chả Que Tre Huyền Anh');
  assert.equal(replaced.featuredDish, 'Bún chả que tre');
  assert.deepEqual(replaced.dishes, ['Bún chả que tre']);
  assert.equal(replaced.simpleMacros, undefined);
  assert.equal(replaced.address, '33 P. Hàng Giầy, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội');
  assert.equal(replaced.zone, 'Old Quarter');
  assert.equal(replaced.geoCoordinates.lat, 21.035);
  assert.equal(replaced.geoCoordinates.lng, 105.8513);
  assert.equal(replaced.rating, 4.5);
  assert.equal(replaced.reviewCount, 1148);
  assert.equal(replaced.googleReviewsText, '1.148 bài viết');
  assert.equal(replaced.openHours, '08:00–22:00');
  assert.equal(replaced.priceRange, '1-100.000 ₫');
  assert.equal(replaced.embedMapUrl, undefined);
  assert.equal(replaced.images?.length, 3);
  assert.equal(replaced.topQuote, 'Bún chả kẹp que tre nướng than rất thơm.');
});

test('buildLiveScrapedReviews converts place recentReviews and sorts freshest-first prioritizing place-20', () => {
  const places: Place[] = [
    {
      ...baseOwnedPlace,
      id: 'place-1',
      name: 'Phở Bò Lâm',
      recentReviews: [
        { authorName: 'A', role: 'Visitor', rating: 5, relativeTime: '2 tháng trước', comment: 'Older review' },
        { authorName: 'B', role: 'Local resident', rating: 4, relativeTime: '1 tuần trước', comment: 'Week review' }
      ]
    },
    {
      ...baseOwnedPlace,
      id: 'place-20',
      name: 'Bún Chả Que Tre Huyền Anh',
      recentReviews: [
        { authorName: 'C', role: 'Local resident', rating: 5, relativeTime: '5 ngày trước', comment: 'Fresh place-20 review' }
      ]
    }
  ];

  const ledger = buildLiveScrapedReviews(places);
  assert.equal(ledger.length, 3);
  assert.equal(ledger[0].placeId, 'place-20');
  assert.equal(ledger[0].time, 'Google Maps • 5 ngày trước');
  assert.equal(ledger[1].comment, 'Week review');
  assert.equal(ledger[2].comment, 'Older review');
});

test('sortAndFilterReviews & computeReviewTierCounts: sorts worst-to-best, best-to-worst, and filters rating tiers', () => {
  const sampleReviews: Review[] = [
    { id: 'r1', placeId: 'p1', placeName: 'Spot', authorName: 'A', author: 'A', role: 'Visitor', rating: 5.0, comment: 'Great', time: '1d ago' },
    { id: 'r2', placeId: 'p1', placeName: 'Spot', authorName: 'B', author: 'B', role: 'Local resident', rating: 1.0, comment: 'Bad', time: '2d ago' },
    { id: 'r3', placeId: 'p1', placeName: 'Spot', authorName: 'C', author: 'C', role: 'Visitor', rating: 3.0, comment: 'Okay', time: '3d ago' },
    { id: 'r4', placeId: 'p1', placeName: 'Spot', authorName: 'D', author: 'D', role: 'Local resident', rating: 2.0, comment: 'Underwhelming', time: '4d ago' },
    { id: 'r5', placeId: 'p1', placeName: 'Spot', authorName: 'E', author: 'E', role: 'Visitor', rating: 4.0, comment: 'Nice', time: '5d ago' }
  ];

  const worstToBest = sortAndFilterReviews(sampleReviews, { sortBy: 'worst-to-best' });
  assert.deepEqual(worstToBest.map((r) => r.rating), [1.0, 2.0, 3.0, 4.0, 5.0]);

  const bestToWorst = sortAndFilterReviews(sampleReviews, { sortBy: 'best-to-worst' });
  assert.deepEqual(bestToWorst.map((r) => r.rating), [5.0, 4.0, 3.0, 2.0, 1.0]);

  const lowOnly = sortAndFilterReviews(sampleReviews, { sortBy: 'worst-to-best', ratingFilter: 'low' });
  assert.deepEqual(lowOnly.map((r) => r.id), ['r2', 'r4']);

  const midOnly = sortAndFilterReviews(sampleReviews, { ratingFilter: 'mid' });
  assert.deepEqual(midOnly.map((r) => r.id), ['r3']);

  const highOnly = sortAndFilterReviews(sampleReviews, { sortBy: 'best-to-worst', ratingFilter: 'high' });
  assert.deepEqual(highOnly.map((r) => r.id), ['r1', 'r5']);

  assert.deepEqual(computeReviewTierCounts(sampleReviews), {
    all: 5,
    low: 2,
    mid: 1,
    high: 2
  });
});

test('classifyReviewLanguage, computeReviewLanguageCounts & languageFilter separate VN vs EN/other cleanly', () => {
  assert.equal(
    classifyReviewLanguage('Cà phê trứng rất ngon, béo ngậy nhưng không gian hơi chật.'),
    'vn'
  );
  assert.equal(
    classifyReviewLanguage('do an ngon lam, gia re va phuc vu nhanh'),
    'vn'
  );
  assert.equal(
    classifyReviewLanguage(
      'Authentic 1946 egg coffee in Hoàn Kiếm! The Phở nearby was also great, friendly staff.'
    ),
    'en'
  );
  assert.equal(
    classifyReviewLanguage('Très bon café aux œufs près du lac Hoàn Kiếm, service rapide.'),
    'en'
  );

  const mixedReviews: Review[] = [
    { id: 'v1', placeId: 'p1', placeName: 'Café Giảng', authorName: 'Lan', author: 'Lan', role: 'Local resident', rating: 5, comment: 'Cà phê trứng béo thơm ngon tuyệt vời.', time: '1d ago' },
    { id: 'v2', placeId: 'p1', placeName: 'Café Giảng', authorName: 'Minh', author: 'Minh', role: 'Local resident', rating: 2, comment: 'Quán hơi đông và phục vụ khá chậm.', time: '2d ago' },
    { id: 'e1', placeId: 'p1', placeName: 'Café Giảng', authorName: 'Elena', author: 'Elena', role: 'Visitor', rating: 4.5, comment: 'Rich espresso flavor with sweet custard foam in Hoàn Kiếm.', time: '3d ago' },
    { id: 'e2', placeId: 'p1', placeName: 'Café Giảng', authorName: 'Mark', author: 'Mark', role: 'Visitor', rating: 1.5, comment: 'Too crowded and waited 25 minutes for a table.', time: '4d ago' }
  ];

  assert.deepEqual(computeReviewLanguageCounts(mixedReviews), {
    all: 4,
    vn: 2,
    en: 2
  });

  const vnOnly = sortAndFilterReviews(mixedReviews, { languageFilter: 'vn', sortBy: 'worst-to-best' });
  assert.deepEqual(vnOnly.map((r) => r.id), ['v2', 'v1']);

  const enOnly = sortAndFilterReviews(mixedReviews, { languageFilter: 'en', sortBy: 'worst-to-best' });
  assert.deepEqual(enOnly.map((r) => r.id), ['e2', 'e1']);

  assert.equal(isAllowedImageUrl('https://lh3.googleusercontent.com/grass-cs/sample=w800-h500-k-no'), true);
  assert.equal(isAllowedImageUrl('javascript:alert(1)'), false);
});

import fs from 'node:fs';
import path from 'node:path';

test('buildLiveScrapedReviews skips retired place-15, placeholders, empty comments, and external links', () => {
  const places: Place[] = [
    {
      ...baseOwnedPlace,
      id: 'place-15',
      pinNumber: 15,
      name: 'Retired Place',
      recentReviews: [
        { authorName: 'Ghost', role: 'Visitor', rating: 5, relativeTime: '1 day ago', comment: 'Should be excluded' }
      ]
    },
    {
      ...baseOwnedPlace,
      id: 'place-32',
      pinNumber: 32,
      name: '',
      isPlaceholder: true,
      recentReviews: [
        { authorName: 'Blank', role: 'Visitor', rating: 5, relativeTime: '1 day ago', comment: 'Should be excluded' }
      ]
    },
    {
      ...baseOwnedPlace,
      id: 'place-7',
      recentReviews: [
        { authorName: 'Hùng', role: 'Local resident', rating: 5, relativeTime: '2 ngày trước', comment: 'Thịt nướng than hoa rất thơm.' },
        { authorName: '', role: 'Visitor', rating: 5, relativeTime: '2 days ago', comment: 'No author' },
        { authorName: 'Spammer', role: 'Visitor', rating: 5, relativeTime: '2 days ago', comment: 'Watch https://youtu.be/U_VHzYYC8as' }
      ]
    }
  ];

  const reviews = buildLiveScrapedReviews(places);
  assert.equal(reviews.length, 1);
  assert.equal(reviews[0].placeId, 'place-7');
  assert.equal(reviews[0].authorName, 'Hùng');
});

test('scrapedOwnedPlaces.json contains strictly authentic Google Maps reviews for active places with no place-15 or link spam', () => {
  const jsonPath = path.resolve(process.cwd(), 'src/data/scrapedOwnedPlaces.json');
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as ScrapedGmapsPlace[];

  assert.ok(raw.length >= 46, `Expected at least 46 active spots, got ${raw.length}`);
  assert.equal(raw.some((p) => p.id === 'place-15' || p.pinNumber === 15), false);
  const place78 = raw.find((p) => p.id === 'place-78');
  assert.ok(place78, 'Missing place-78 (Bún Ốc Thúy - Đồng Xuân) in scrapedOwnedPlaces.json');
  assert.equal(place78.zone, 'Đồng Xuân');

  for (const expectedId of ['place-33', 'place-34', 'place-68', 'place-69', 'place-70']) {
    const match = raw.find((p) => p.id === expectedId);
    assert.ok(match, `Missing ${expectedId} in scrapedOwnedPlaces.json`);
    assert.ok(Array.isArray(match.images) && match.images.length >= 4, `${expectedId} must have >= 4 real gallery images`);
    assert.ok(Array.isArray(match.recentReviews) && match.recentReviews.length >= 4, `${expectedId} must have >= 4 authentic reviews`);
  }

  for (const place of raw) {
    assert.ok(place.id, 'Place must have an id');
    assert.ok(
      place.googleMapsUrl && /google\.com\/maps|maps\.google\.com/i.test(place.googleMapsUrl),
      `${place.id} must have a valid Google Maps URL`
    );
    assert.ok(Array.isArray(place.recentReviews) && place.recentReviews.length > 0, `${place.id} must include authentic Google Maps reviews`);
    for (const rev of place.recentReviews) {
      assert.ok(rev.authorName && rev.authorName.trim().length > 0, `${place.id} review missing author`);
      assert.ok(rev.comment && rev.comment.trim().length > 0, `${place.id} review missing comment`);
      assert.ok(rev.relativeTime && rev.relativeTime.trim().length > 0, `${place.id} review missing timestamp`);
      assert.ok(rev.rating >= 1 && rev.rating <= 5, `${place.id} review invalid rating`);
      assert.equal(/https?:\/\/|youtu\.be|youtube\.com/i.test(rev.comment), false, `${place.id} review contains link spam`);
    }
  }
});




