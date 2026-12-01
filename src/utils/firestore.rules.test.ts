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
      auth.provider !== 'anonymous' &&
      auth.emailVerified !== false
  );
}

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

function isValidPlace(data: Record<string, any>): boolean {
  const coords = data.coordinates;
  const isBlankSlot = data.isPlaceholder === true;

  const validText =
    typeof data.name === 'string' &&
    data.name.length <= 120 &&
    typeof data.featuredDish === 'string' &&
    data.featuredDish.length <= 160 &&
    typeof data.address === 'string' &&
    data.address.length <= 200 &&
    typeof data.imageUrl === 'string' &&
    data.imageUrl.length <= 2048 &&
    (isBlankSlot ||
      (data.name.length >= 1 &&
        data.featuredDish.length >= 1 &&
        data.address.length >= 1 &&
        data.imageUrl.length >= 1));

  const validSimpleMacros =
    data.simpleMacros === undefined ||
    (typeof data.simpleMacros === 'object' && data.simpleMacros !== null);

  return (
    validText &&
    validSimpleMacros &&
    VALID_ZONES.includes(data.zone) &&
    coords &&
    typeof coords.lat === 'number' &&
    coords.lat >= 21.02 &&
    coords.lat <= 21.042 &&
    typeof coords.lng === 'number' &&
    coords.lng >= 105.84 &&
    coords.lng <= 105.862 &&
    typeof data.filters === 'object' &&
    typeof data.avgRating === 'number' &&
    data.avgRating >= 0 &&
    data.avgRating <= 5 &&
    typeof data.reviewCount === 'number' &&
    data.reviewCount >= 0
  );
}

function isValidReview(data: Record<string, any>, auth: AuthContext | null): boolean {
  if (!isSignedIn(auth)) return false;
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
  return (
    typeof data.uid === 'string' &&
    data.uid === auth.uid &&
    typeof data.displayName === 'string' &&
    data.displayName.length >= 1 &&
    data.displayName.length <= 80 &&
    ['Local Guide', 'Food Reviewer', 'Community Admin'].includes(data.role) &&
    Array.isArray(data.badges) &&
    data.badges.length <= 10 &&
    typeof data.verifiedReviewsCount === 'number' &&
    data.verifiedReviewsCount >= 0
  );
}

function evaluateCreatePlace(
  placeId: string,
  incoming: Record<string, any>,
  auth: AuthContext | null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (!isSignedIn(auth) || !isValidId(placeId) || !isValidPlace(incoming)) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOWED';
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

test('Verified Google user can create valid place, review, and contributor', () => {
  assert.equal(evaluateCreatePlace('place-1', validPlace, validAuth), 'ALLOWED');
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

test('Rule #7: All 13 zones and blank placeholder slots with simpleMacros are supported cleanly', () => {
  for (const zone of VALID_ZONES) {
    assert.equal(
      evaluateCreatePlace(
        'place-7',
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
      'ALLOWED'
    );
  }

  // Non-placeholder with empty name must be rejected
  assert.equal(
    evaluateCreatePlace(
      'place-8',
      { ...validPlace, name: '', isPlaceholder: false },
      validAuth
    ),
    'PERMISSION_DENIED'
  );

  // Unknown zone must be rejected
  assert.equal(
    evaluateCreatePlace(
      'place-9',
      { ...validPlace, zone: 'Unknown Zone' },
      validAuth
    ),
    'PERMISSION_DENIED'
  );
});
