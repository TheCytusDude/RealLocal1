export type Zone =
  | 'Old Quarter'
  | 'Lake Area'
  | 'French Quarter'
  | 'Đồng Xuân'
  | 'Cửa Nam'
  | 'Tràng Tiền'
  | 'Phùng Hưng'
  | 'Tạ Hiện'
  | 'Hàng Buồm'
  | 'Chương Dương'
  | 'Lý Thường Kiệt'
  | 'Cửa Đông'
  | 'Nhà Thờ';

export type MealType = 'Breakfast' | 'Lunch' | 'Dinner';

export type ReviewerRole = 'Local resident' | 'Visitor';

export type ReviewSource = 'web-user' | 'google-maps';

export type ContributorRole = 'Local Guide' | 'Food Reviewer' | 'Community Admin';

export type Language = 'en' | 'vn';

export type PriceLevel = 1 | 2 | 3;

export interface Coordinates {
  x: number;
  y: number;
}

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface PlaceFilters {
  establishmentType: string;
  mealTypes: MealType[];
  cuisines: string[];
  dietary: string[];
  dishes: string[];
  badges: string[];
}

export interface SimpleFoodMacros {
  dishName?: string;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
}

export interface ScrapedReviewItem {
  id?: string;
  authorName: string;
  authorMeta?: string;
  role: ReviewerRole;
  rating: number;
  relativeTime: string;
  comment: string;
}

export interface Place {
  id: string;
  name: string;
  featuredDish: string;
  vietnameseDish: string;
  description?: string;
  descriptionVn?: string;
  history?: string;
  historyVn?: string;
  whyFamous?: string;
  whyFamousVn?: string;
  famousSince?: string;
  famousSinceVn?: string;
  whatMakesItSpecial?: string;
  whatMakesItSpecialVn?: string;
  address: string;
  zone: Zone;
  avgRating: number;
  rating: number;
  reviewCount: number;
  reviewsCount: number;
  meals: MealType[];
  cuisines: string[];
  dietary: string[];
  dishes?: string[];
  badges: string[];
  filters?: PlaceFilters;
  coordinates: Coordinates;
  geoCoordinates: GeoCoordinates;
  topQuote: string;
  imageUrl: string;
  images?: string[];
  imagePrompt: string;
  pinNumber: number;
  priceLevel: PriceLevel;
  openHours?: string;
  priceRange?: string;
  phone?: string;
  website?: string;
  googleCategory?: string;
  googleReviewsText?: string;
  recentReviews?: ScrapedReviewItem[];
  embedMapUrl?: string;
  googleMapsUrl?: string;
  createdByUid?: string;
  createdAt?: string;
  isPlaceholder?: boolean;
  simpleMacros?: SimpleFoodMacros;
}

export interface Review {
  id: string;
  placeId: string;
  placeName: string;
  uid?: string;
  authorName: string;
  author: string;
  isAnonymous?: boolean;
  role: ReviewerRole;
  source?: ReviewSource;
  rating: number;
  comment: string;
  time: string;
  createdAtMs?: number;
  isCurrentUser?: boolean;
}

export interface Contributor {
  id: string;
  uid: string;
  displayName: string;
  role: ContributorRole;
  badges: string[];
  verifiedReviewsCount: number;
  neighborhood?: string;
  createdAt?: string;
}

export type SortOption = 'default' | 'rating-desc' | 'reviews-desc' | 'price-asc';

export type SlotStatusFilter = 'all' | 'filled' | 'open';

export type MacroFocusFilter =
  | 'light-kcal'
  | 'high-protein'
  | 'low-carb'
  | 'balanced'
  | 'hearty-feast';

export interface DailySyncPlaceOverride {
  placeId: string;
  priceRange?: string;
  priceLevel?: PriceLevel;
  simpleMacros?: SimpleFoodMacros;
  rating?: number;
  reviewCount?: number;
  openHours?: string;
  sourceUrl?: string;
  updatedAt: string;
}

export interface DailySyncSnapshot {
  date: string;
  syncedAt: string;
  engine: 'firecrawl' | 'gmaps-embed-live' | 'verified-baseline';
  firecrawlConfigured: boolean;
  updatedCount: number;
  totalPlaces: number;
  overrides: Record<string, DailySyncPlaceOverride>;
}

export interface FilterState {
  zone: 'all' | Zone;
  status?: SlotStatusFilter;
  meal: MealType | null;
  cuisine?: string | null;
  dietary?: string | null;
  priceLevel?: PriceLevel | null;
  maxPriceVnd?: number | null;
  macroFocus?: MacroFocusFilter | null;
  maxCalories?: number | null;
  minProtein?: number | null;
  minRating: number;
  dish: string | null;
  badge: string | null;
  searchQuery: string;
  sortBy?: SortOption;
}

export type ActiveModal = 'street-food' | 'curator-picks' | 'guidelines' | null;

export type PortionMultiplier = 0.5 | 1 | 1.5;

export interface MacroModifier {
  id: string;
  label: string;
  vietnameseNote: string;
  caloriesDelta: number;
  proteinDelta: number;
  carbsDelta: number;
  fatDelta: number;
  sodiumDelta: number;
  fiberDelta?: number;
}

export interface VddIngredientItem {
  nameVi: string;
  nameEn: string;
  weightG: number;
  calories: number | null;
  note?: string;
}

export interface VddMicronutrientProfile {
  vitaminAUg?: number;
  betaCaroteneUg?: number;
  vitaminCMg?: number;
  calciumMg?: number;
  ironMg?: number;
  zincMg?: number;
  magnesiumMg?: number;
  potassiumMg?: number;
  sodiumMg: number;
  saltEquivalentG: number;
  cholesterolMg?: number;
  mufaPufaG?: number;
  transfatMg?: number;
}

export interface DishMacroProfile {
  id?: string;
  placeId: string;
  placeName: string;
  dishName: string;
  vietnameseTitle?: string;
  englishTitle?: string;
  vddCode?: string;
  vddPdfUrl?: string;
  vddSourceAuthority?: string;
  servingSizeLabel: string;
  totalWeightG?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  satietyTag: string;
  nutritionNote: string;
  ingredients?: VddIngredientItem[];
  micronutrients?: VddMicronutrientProfile;
  modifiers: MacroModifier[];
}

export interface MacroLogEntry {
  id: string;
  placeId: string;
  profileId?: string;
  placeName: string;
  dishName: string;
  portion: PortionMultiplier;
  selectedModifierIds: string[];
  mealSlot: MealType;
}

export interface MacroGoalPreset {
  id: string;
  name: string;
  subtitle: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sodiumLimit: number;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}


