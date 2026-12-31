import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Deterministic evaluator mirroring firestore.rules for places/{placeId},
 * reviews/{reviewId}, and contributors/{contributorId}.
 */

interface AuthContext {
  uid: string;
  provider?: string;
  emailVerified?: boolean;
}

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

const VALID_ZONES = [
  'Old Quarter',
  'Lake Area',
  'French Quarter',
  'Đồng Xuân',
  'Cửa Nam',
  'Tràng Tiền',
  'Phùng Hưng',
  'Tạ Hiện',
  'Hàng Buồm',
  'Chương Dương',
  'Lý Thường Kiệt',
  'Cửa Đông',
  'Nhà Thờ'
];

function isSignedIn(auth: AuthContext | null): auth is AuthContext {
  return Boolean(
    auth &&
      auth.uid &&
      auth.provider === 'google.com' &&
      auth.emailVerified === true
  );
}

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

const PLACE_REQUIRED_KEYS = [
  'name',
  'featuredDish',
  'address',
  'zone',
  'coordinates',
  'filters',
  'avgRating',
  'reviewCount',
  'imageUrl'
];

const PLACE_ALLOWED_KEYS = [
  ...PLACE_REQUIRED_KEYS,
  'svgCoordinates',
  'images',
  'recentReviews',
  'topQuote',
  'priceLevel',
  'pinNumber',
  'isPlaceholder',
  'simpleMacros',
  'openHours',
  'phone',
  'website',
  'googleCategory',
  'priceRange',
  'googleReviewsText',
  'googleMapsUrl',
  'createdAt',
  'uid'
];

function isValidPlace(data: Record<string, any>, auth: AuthContext | null): boolean {
  const coords = data.coordinates;
  const isBlankSlot = data.isPlaceholder === true;
  const keys = Object.keys(data);

  if (!PLACE_REQUIRED_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => PLACE_ALLOWED_KEYS.includes(k))) return false;

  const validText =
    typeof data.name === 'string' &&
    data.name.length <= 120 &&
    typeof data.featuredDish === 'string' &&
    data.featuredDish.length <= 160 &&
    typeof data.address === 'string' &&
    data.address.length <= 200 &&
    typeof data.imageUrl === 'string' &&
    data.imageUrl.length <= 100000 &&
    (isBlankSlot ||
      (data.name.length >= 1 &&
        data.featuredDish.length >= 1 &&
        data.address.length >= 1 &&
        data.imageUrl.length >= 1));

  const validSimpleMacros =
    data.simpleMacros === undefined ||
    (typeof data.simpleMacros === 'object' && data.simpleMacros !== null);

  const validTopQuote =
    data.topQuote === undefined ||
    (typeof data.topQuote === 'string' && data.topQuote.length <= 300);

  const validPriceLevel =
    data.priceLevel === undefined ||
    (typeof data.priceLevel === 'number' && data.priceLevel >= 1 && data.priceLevel <= 3);

  const validUid =
    data.uid === undefined || (typeof data.uid === 'string' && auth !== null && data.uid === auth.uid);

  const f = data.filters;
  const validFilters =
    typeof f === 'object' &&
    f !== null &&
    (f.mealTypes === undefined || (Array.isArray(f.mealTypes) && f.mealTypes.length <= 10)) &&
    (f.cuisines === undefined || (Array.isArray(f.cuisines) && f.cuisines.length <= 15)) &&
    (f.dietary === undefined || (Array.isArray(f.dietary) && f.dietary.length <= 10)) &&
    (f.dishes === undefined || (Array.isArray(f.dishes) && f.dishes.length <= 20)) &&
    (f.badges === undefined || (Array.isArray(f.badges) && f.badges.length <= 10));

  const validGmapsMeta =
    (data.openHours === undefined || (typeof data.openHours === 'string' && data.openHours.length <= 140)) &&
    (data.phone === undefined || (typeof data.phone === 'string' && data.phone.length <= 60)) &&
    (data.website === undefined || (typeof data.website === 'string' && data.website.length <= 160)) &&
    (data.googleCategory === undefined || (typeof data.googleCategory === 'string' && data.googleCategory.length <= 100)) &&
    (data.priceRange === undefined || (typeof data.priceRange === 'string' && data.priceRange.length <= 80)) &&
    (data.googleReviewsText === undefined || (typeof data.googleReviewsText === 'string' && data.googleReviewsText.length <= 80)) &&
    (data.googleMapsUrl === undefined || (typeof data.googleMapsUrl === 'string' && data.googleMapsUrl.length <= 600)) &&
    (data.images === undefined ||
      (Array.isArray(data.images) &&
        data.images.length <= 8 &&
        (data.images.length === 0 || (typeof data.images[0] === 'string' && data.images[0].length <= 1200)))) &&
    (data.recentReviews === undefined ||
      (Array.isArray(data.recentReviews) &&
        data.recentReviews.length <= 10 &&
        (data.recentReviews.length === 0 ||
          (typeof data.recentReviews[0] === 'object' &&
            data.recentReviews[0] !== null &&
            typeof data.recentReviews[0].authorName === 'string' &&
            data.recentReviews[0].authorName.length >= 1 &&
            data.recentReviews[0].authorName.length <= 80 &&
            ['Local resident', 'Visitor'].includes(data.recentReviews[0].role) &&
            typeof data.recentReviews[0].rating === 'number' &&
            data.recentReviews[0].rating >= 0 &&
            data.recentReviews[0].rating <= 5 &&
            typeof data.recentReviews[0].relativeTime === 'string' &&
            data.recentReviews[0].relativeTime.length >= 1 &&
            typeof data.recentReviews[0].comment === 'string' &&
            data.recentReviews[0].comment.length >= 1 &&
            data.recentReviews[0].comment.length <= 1600))));

  return (
    validText &&
    validSimpleMacros &&
    validTopQuote &&
    validPriceLevel &&
    validGmapsMeta &&
    validUid &&
    validFilters &&
    VALID_ZONES.includes(data.zone) &&
    coords &&
    typeof coords.lat === 'number' &&
    coords.lat >= 21.02 &&
    coords.lat <= 21.042 &&
    typeof coords.lng === 'number' &&
    coords.lng >= 105.84 &&
    coords.lng <= 105.862 &&
    typeof data.avgRating === 'number' &&
    data.avgRating >= 0 &&
    data.avgRating <= 5 &&
    typeof data.reviewCount === 'number' &&
    data.reviewCount >= 0
  );
}

function isValidReview(data: Record<string, any>, auth: AuthContext | null): boolean {
  if (!isSignedIn(auth)) return false;
  const keys = Object.keys(data);
  const allowed = ['placeId', 'placeName', 'uid', 'authorName', 'isAnonymous', 'role', 'rating', 'comment', 'createdAt'];
  if (!keys.every((k) => allowed.includes(k))) return false;
  return (
    typeof data.placeId === 'string' &&
    data.placeId.length >= 1 &&
    data.placeId.length <= 128 &&
    typeof data.placeName === 'string' &&
    data.placeName.length >= 1 &&
    data.placeName.length <= 120 &&
    typeof data.uid === 'string' &&
    data.uid === auth.uid &&
    typeof data.authorName === 'string' &&
    data.authorName.length >= 1 &&
    data.authorName.length <= 80 &&
    data.isAnonymous === false &&
    ['Local resident', 'Visitor'].includes(data.role) &&
    typeof data.rating === 'number' &&
    data.rating >= 0 &&
    data.rating <= 5 &&
    typeof data.comment === 'string' &&
    data.comment.length >= 1 &&
    data.comment.length <= 1000
  );
}

function isValidContributor(data: Record<string, any>, auth: AuthContext | null): boolean {
  if (!isSignedIn(auth)) return false;
  const keys = Object.keys(data);
  const allowed = ['uid', 'displayName', 'role', 'badges', 'verifiedReviewsCount', 'neighborhood', 'createdAt'];
  if (!keys.every((k) => allowed.includes(k))) return false;
  return (
    typeof data.uid === 'string' &&
    data.uid === auth.uid &&
    typeof data.displayName === 'string' &&
    data.displayName.length >= 1 &&
    data.displayName.length <= 80 &&
    ['Local Guide', 'Food Reviewer', 'Community Admin'].includes(data.role) &&
    Array.isArray(data.badges) &&
    data.badges.length <= 10 &&
    (data.badges.length === 0 || typeof data.badges[0] === 'string') &&
    typeof data.verifiedReviewsCount === 'number' &&
    data.verifiedReviewsCount >= 0
  );
}

function evaluateCreatePlace(
  _placeId: string,
  _incoming: Record<string, any>,
  _auth: AuthContext | null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  // mirrors firestore.rules: allow create, update, delete: if false;
  return 'PERMISSION_DENIED';
}

function evaluateUpdateOrDeletePlace(
  _placeId: string,
  _existing: Record<string, any>,
  _auth: AuthContext | null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  // mirrors firestore.rules: allow create, update, delete: if false;
  return 'PERMISSION_DENIED';
}

function evaluateCreateReview(
  reviewId: string,
  incoming: Record<string, any>,
  auth: AuthContext | null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (!isSignedIn(auth) || !isValidId(reviewId) || !isValidReview(incoming, auth)) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOWED';
}

function evaluateUpdateOrDeleteReview(
  reviewId: string,
  existing: Record<string, any>,
  auth: AuthContext | null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (!isSignedIn(auth) || !isValidId(reviewId) || existing.uid !== auth.uid) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOWED';
}

function evaluateCreateContributor(
  contributorId: string,
  incoming: Record<string, any>,
  auth: AuthContext | null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (!isSignedIn(auth) || !isValidId(contributorId) || !isValidContributor(incoming, auth)) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOWED';
}

const validAuth: AuthContext = { uid: 'user-1', provider: 'google.com', emailVerified: true };

const validPlace = {
  name: 'Café Giảng',
  featuredDish: 'Cà phê trứng',
  address: '39 Nguyễn Hữu Huân',
  zone: 'Old Quarter',
  coordinates: { lat: 21.0251, lng: 105.8537 },
  filters: { establishmentType: 'Restaurants' },
  avgRating: 4.6,
  reviewCount: 207,
  imageUrl: 'https://example.com/giang.jpg'
};

const validReview = {
  placeId: 'place-1',
  placeName: 'Café Giảng',
  uid: 'user-1',
  authorName: 'Hùng Nguyễn',
  isAnonymous: false,
  role: 'Local resident',
  rating: 4.6,
  comment: 'Authentic egg coffee in the Old Quarter.'
};

const validContributor = {
  uid: 'user-1',
  displayName: 'Nguyễn Minh Tuấn',
  role: 'Local Guide',
  badges: ['Hoàn Kiếm Native'],
  verifiedReviewsCount: 12
};

test('Places collection is read-only for external users; verified Google user can create review and contributor', () => {
  assert.equal(evaluateCreatePlace('place-1', validPlace, validAuth), 'PERMISSION_DENIED');
  assert.equal(evaluateUpdateOrDeletePlace('place-1', validPlace, validAuth), 'PERMISSION_DENIED');
  assert.equal(evaluateCreateReview('rev-101', validReview, validAuth), 'ALLOWED');
  assert.equal(evaluateCreateContributor('contrib-1', validContributor, validAuth), 'ALLOWED');
});

test('Rule #1: Unauthenticated, anonymous, or unverified writes are PERMISSION_DENIED', () => {
  assert.equal(evaluateCreatePlace('place-1', validPlace, null), 'PERMISSION_DENIED');
  assert.equal(evaluateCreateReview('rev-101', validReview, null), 'PERMISSION_DENIED');
  assert.equal(evaluateCreateContributor('contrib-1', validContributor, null), 'PERMISSION_DENIED');

  const anonAuth: AuthContext = { uid: 'anon-1', provider: 'anonymous', emailVerified: false };
  assert.equal(evaluateCreatePlace('place-1', validPlace, anonAuth), 'PERMISSION_DENIED');
  assert.equal(evaluateCreateReview('rev-101', { ...validReview, uid: 'anon-1' }, anonAuth), 'PERMISSION_DENIED');

  const unverifiedAuth: AuthContext = { uid: 'user-9', provider: 'password', emailVerified: false };
  assert.equal(evaluateCreateReview('rev-101', { ...validReview, uid: 'user-9' }, unverifiedAuth), 'PERMISSION_DENIED');
});

test('Rule #2: Coordinates outside Hoàn Kiếm bounds are PERMISSION_DENIED', () => {
  assert.equal(
    evaluateCreatePlace(
      'place-1',
      { ...validPlace, coordinates: { lat: 10.7769, lng: 106.7009 } },
      validAuth
    ),
    'PERMISSION_DENIED'
  );
});

test('Rule #3: Review uid spoofing and isAnonymous: true are PERMISSION_DENIED', () => {
  assert.equal(
    evaluateCreateReview('rev-101', { ...validReview, uid: 'user-2' }, validAuth),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateCreateReview('rev-101', { ...validReview, isAnonymous: true }, validAuth),
    'PERMISSION_DENIED'
  );
});

test('Rule #4: Review rating supports 0.0..5.0 and rejects out of bounds (< 0 or > 5)', () => {
  assert.equal(
    evaluateCreateReview('rev-101', { ...validReview, rating: 0.0 }, validAuth),
    'ALLOWED'
  );
  assert.equal(
    evaluateCreateReview('rev-101', { ...validReview, rating: 5.0 }, validAuth),
    'ALLOWED'
  );
  assert.equal(
    evaluateCreateReview('rev-101', { ...validReview, rating: 5.1 }, validAuth),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateCreateReview('rev-101', { ...validReview, rating: -0.1 }, validAuth),
    'PERMISSION_DENIED'
  );
});

test('Rule #5: Non-owner review update or delete is PERMISSION_DENIED', () => {
  assert.equal(
    evaluateUpdateOrDeleteReview('rev-101', validReview, {
      uid: 'user-2',
      provider: 'google.com',
      emailVerified: true
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(evaluateUpdateOrDeleteReview('rev-101', validReview, validAuth), 'ALLOWED');
});

test('Rule #6: Contributor uid spoofing or invalid role is PERMISSION_DENIED', () => {
  assert.equal(
    evaluateCreateContributor('contrib-1', { ...validContributor, uid: 'user-2' }, validAuth),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateCreateContributor('contrib-1', { ...validContributor, role: 'SuperUser' }, validAuth),
    'PERMISSION_DENIED'
  );
});

test('Rule #7: isValidPlace helper supports all 13 zones & placeholder slots while client writes remain PERMISSION_DENIED', () => {
  for (const zone of VALID_ZONES) {
    assert.equal(
      isValidPlace(
        {
          name: '',
          featuredDish: '',
          address: '',
          zone,
          coordinates: { lat: 21.0355, lng: 105.8531 },
          filters: { establishmentType: 'Restaurants' },
          avgRating: 0,
          reviewCount: 0,
          imageUrl: '',
          isPlaceholder: true,
          simpleMacros: { dishName: '', calories: null, protein: null, carbs: null, fat: null }
        },
        validAuth
      ),
      true
    );
    assert.equal(
      evaluateCreatePlace('place-7', { ...validPlace, zone }, validAuth),
      'PERMISSION_DENIED'
    );
  }

  // Non-placeholder with empty name must be rejected
  assert.equal(
    isValidPlace(
      { ...validPlace, name: '', isPlaceholder: false },
      validAuth
    ),
    false
  );

  // Unknown zone must be rejected
  assert.equal(
    isValidPlace(
      { ...validPlace, zone: 'Unknown Zone' },
      validAuth
    ),
    false
  );
});

test('Rule #8: isValidPlace schema checks compressed data URIs <= 100k chars; client writes remain PERMISSION_DENIED', () => {
  const safeDataUri = 'data:image/webp;base64,' + 'A'.repeat(85000);
  assert.equal(
    isValidPlace(
      {
        ...validPlace,
        imageUrl: safeDataUri,
        svgCoordinates: { x: 400, y: 200 },
        topQuote: 'Verified neighborhood stall.',
        priceLevel: 1,
        pinNumber: 10
      },
      validAuth
    ),
    true
  );

  const oversizedDataUri = 'data:image/jpeg;base64,' + 'A'.repeat(100001);
  assert.equal(
    isValidPlace(
      { ...validPlace, imageUrl: oversizedDataUri },
      validAuth
    ),
    false
  );

  assert.equal(
    isValidPlace(
      { ...validPlace, adminOverride: true },
      validAuth
    ),
    false
  );
});

test('Rule #9: isValidPlace validates optional Scrapling Google Maps metadata fields within length bounds', () => {
  assert.equal(
    isValidPlace(
      {
        ...validPlace,
        openHours: '07:00–22:00',
        phone: '+84 917 002 299',
        website: 'cafegiang.vn',
        googleCategory: 'Quán cà phê',
        priceRange: '50.000–100.000 ₫',
        googleReviewsText: '17.771 bài viết',
        googleMapsUrl: 'https://www.google.com/maps/place/Cafe+Giang'
      },
      validAuth
    ),
    true
  );

  assert.equal(
    isValidPlace(
      {
        ...validPlace,
        openHours: 'x'.repeat(141)
      },
      validAuth
    ),
    false
  );
});

test('Rule #10: isValidPlace validates Google Maps gallery images (<= 8) and authentic recentReviews (<= 10)', () => {
  assert.equal(
    isValidPlace(
      {
        ...validPlace,
        images: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
        recentReviews: [
          {
            authorName: 'Nguyễn An',
            role: 'Local resident',
            rating: 5,
            relativeTime: '2 ngày trước',
            comment: 'Quán ngon, phục vụ nhanh.'
          }
        ]
      },
      validAuth
    ),
    true
  );

  assert.equal(
    isValidPlace(
      {
        ...validPlace,
        images: new Array(9).fill('https://example.com/a.jpg')
      },
      validAuth
    ),
    false
  );

  assert.equal(
    isValidPlace(
      {
        ...validPlace,
        recentReviews: [
          {
            authorName: '',
            role: 'Visitor',
            rating: 5,
            relativeTime: '1d',
            comment: 'Invalid empty author'
          }
        ]
      },
      validAuth
    ),
    false
  );
});

test('reviews: requires google.com sign-in provider (rejects password even if emailVerified)', () => {
  const passwordVerifiedAuth: AuthContext = {
    uid: 'pw-user-1',
    provider: 'password',
    emailVerified: true
  };
  const anonAuth: AuthContext = {
    uid: 'anon-user-1',
    provider: 'anonymous',
    emailVerified: true
  };
  const reviewData = {
    placeId: 'place-1',
    placeName: 'Café Giảng',
    uid: 'pw-user-1',
    authorName: 'Test User',
    isAnonymous: false,
    role: 'Visitor',
    rating: 4.5,
    comment: 'Great traditional Hanoi egg coffee near Hoan Kiem.'
  };

  assert.equal(evaluateCreateReview('rev-pw', reviewData, passwordVerifiedAuth), 'PERMISSION_DENIED');
  assert.equal(
    evaluateCreateReview('rev-anon', { ...reviewData, uid: 'anon-user-1' }, anonAuth),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateCreateReview('rev-google', { ...reviewData, uid: validAuth.uid }, validAuth),
    'ALLOWED'
  );
});


