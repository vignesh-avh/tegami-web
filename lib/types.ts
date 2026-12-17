// --- API Data Models ---

export interface HomeProduct {
  _id: string;
  product_name: string;
  price: number;
  unit: string;
  category?: string;
  imageUrl: string;
  shop_id: string;
  shop_name: string;
  images?: string[];
  shop_pickups?: number;
  shop_reports?: number;
  shop_rating?: number;
  shop_review_count?: number;
  distance?: number;
  isOnSale?: boolean;
  salePrice?: number;
  saleDescription?: string;
  saleEndDate?: string;
  sold_count?: number;
  marketing_tagline?: string;
  discountPercentage?: number;
  last_updated?: string;
  last_asked_at?: string;
}

export interface ProductSectionResponse {
  products: HomeProduct[];
}

export interface DashboardMetrics {
  todayViews: number;
  noStockItems?: number;
  activePromotions: number;
}

export interface UserDetails {
  id?: string;
  role: string;
  coins: number;
  hasEnteredReferral: boolean;
  referral_earnings?: number;
  fullName?: string;
  email?: string;
  city?: string;
  shopName?: string;
  referral_code?: string;
  referral_count?: number;
  livePhotoConsentAccepted?: boolean;
  work_track?: string;
  wallet_balance?: number;
  locationConsentAccepted?: boolean;
  locationConsentTimestamp?: string;
}

export interface PerformanceData {
  date: string;
  sales: number;
  views: number;
}

export interface PerformanceResponse {
  performance: PerformanceData[];
}

export interface LiveFind {
  id: string;
  user_id: string;
  user_name: string;
  shop_id: string;
  shop_name: string;
  shop_location?: { type: string; coordinates: number[] };
  image_url: string;
  price?: number;
  description?: string;
  created_at: string;
  expires_at: string;
  likes_count: number;
  comments: LiveFindComment[];
  distance: number;
  is_own: boolean;
  liked_by?: string[];
  user_level?: number;
  user_level_name?: string;
}

export interface LiveFindComment {
  user_id: string;
  user_name: string;
  text: string;
  created_at: string;
}

export interface LevelInfo {
  level: number;
  level_name: string;
  posts: number;
  views: number;
  likes: number;
  progress: number;
}

export interface LiveFindsFeedResponse {
  posts: LiveFind[];
  level_info?: LevelInfo;
}

export interface LikeResponse {
  success: boolean;
  action: string;
  likes_count: number;
}

export interface CoinTransaction {
  dateTime: string;
  productNames: string[];
  amount: number;
  coins: number;
}

// --- API Data Models ---

export interface HomeProduct {
  _id: string;
  product_name: string;
  price: number;
  unit: string;
  category?: string;
  imageUrl: string;
  shop_id: string;
  shop_name: string;
  images?: string[];
  shop_pickups?: number;
  shop_reports?: number;
  shop_rating?: number;
  shop_review_count?: number;
  distance?: number;
  isOnSale?: boolean;
  salePrice?: number;
  saleDescription?: string;
  saleEndDate?: string;
  sold_count?: number;
  marketing_tagline?: string;
  discountPercentage?: number;
  last_updated?: string;
  last_asked_at?: string;
}

export interface ProductSectionResponse {
  products: HomeProduct[];
}

export interface DashboardMetrics {
  todayViews: number;
  noStockItems?: number;
  activePromotions: number;
}

export interface UserDetails {
  id?: string;
  role: string;
  coins: number;
  hasEnteredReferral: boolean;
  referral_earnings?: number;
  fullName?: string;
  email?: string;
  city?: string;
  shopName?: string;
  referral_code?: string;
  referral_count?: number;
  livePhotoConsentAccepted?: boolean;
  work_track?: string;
  wallet_balance?: number;
  locationConsentAccepted?: boolean;
  locationConsentTimestamp?: string;
}

export interface PerformanceData {
  date: string;
  sales: number;
  views: number;
}

export interface PerformanceResponse {
  performance: PerformanceData[];
}

export interface LiveFind {
  id: string;
  user_id: string;
  user_name: string;
  shop_id: string;
  shop_name: string;
  shop_location?: { type: string; coordinates: number[] };
  image_url: string;
  price?: number;
  description?: string;
  created_at: string;
  expires_at: string;
  likes_count: number;
  comments: LiveFindComment[];
  distance: number;
  is_own: boolean;
  liked_by?: string[];
  user_level?: number;
  user_level_name?: string;
}

export interface LiveFindComment {
  user_id: string;
  user_name: string;
  text: string;
  created_at: string;
}

export interface LevelInfo {
  level: number;
  level_name: string;
  posts: number;
  views: number;
  likes: number;
  progress: number;
}

export interface LiveFindsFeedResponse {
  posts: LiveFind[];
  level_info?: LevelInfo;
}

export interface LikeResponse {
  success: boolean;
  action: string;
  likes_count: number;
}

export interface CoinTransaction {
  dateTime: string;
  productNames: string[];
  amount: number;
  coins: number;
}

export interface CoinHistoryResponse {
  transactions: CoinTransaction[];
}

// --- NEW MODELS ADDED FROM CONCEPT.TXT ---

export interface CartItem {
  product_id: string;
  product_name: string;
  price: number;
  unit: string;
  shop_id: string;
  quantity: number;
  user_id?: string;
  image_url?: string;
  shop_name?: string;
  shop_lat?: number;
  shop_lng?: number;
  shop_pickups?: number;
  shop_reports?: number;
  table_number?: number;  // NEW: Table QR code identifier
}

export interface CheckoutRequest {
  cartData: CartItem[];
}

export interface CheckoutResponse {
  message: string;
  status: string;
  updated_coins?: number;
  coins_earned?: number;
  potential_coins?: number;
}

export interface MarkPickupRewardRequest {
  user_id: string;
  shop_id: string;
  items_count: number;
  order_id?: string;
}

export interface TriggerVisitChargeRequest {
  user_id: string;
  shop_id: string;
  order_id: string;
}

export interface ActivePickupShopLocation {
  shop_id: string;
  shop_name: string;
  lat: number;
  lng: number;
}

export interface ActivePickupOrder {
  _id: string;
  shop_locations: ActivePickupShopLocation[];
  items: string[];
  potential_coins: number;
  reserved_coins?: number;
  route_polyline?: string;
}

export interface ActivePickupsResponse {
  active_pickups: ActivePickupOrder[];
}

export interface CancelOrderRequest {
  user_id: string;
  order_id?: string;
}

export interface CancelNavigationRequest {
  user_id: string;
  order_id?: string;
}

export interface ProductListResponse {
  products: Product[];
}

export interface Product {
  id: string;
  images?: string[];
  name: string;
  price: number;
  unit: string;
  count: number;
  imageUrl: string;
  category?: string;
  inStock: boolean;
  shopId: string;
  isOnSale?: boolean;
  salePrice?: number;
  saleDescription?: string;
  saleEndDate?: string;
  last_updated?: string;
  last_asked_at?: string;
}

export interface UpdateProductRequest {
  product_name: string;
  price: number;
  unit: string;
  category: string;
}

export interface UpdateStockRequest {
  inStock: boolean;
}

export interface PromotionUpdateRequest {
  salePrice: number;
  saleDescription: string;
  durationDays: number;
}

export interface BulkUpdateSectionRequest {
  owner_id: string;
  section: string;
  action: string;
  value: number;
}

export interface BulkUpdateSectionResponse {
  success: boolean;
  modified_count: number;
  message: string;
  new_timestamp?: string;
}

export interface ShopSectionTimestampsResponse {
  last_pressed_in_stock?: string;
  last_pressed_low_stock?: string;
  last_pressed_no_stock?: string;
}

export interface ShopSearchResponse {
  shops: Shop[];
}

export interface Shop {
  _id: string;
  name: string;
  distance?: number;
  rating?: string;
  products?: string[];
  preview_images?: string[];
  total_views?: number;
  total_sales?: number;
  pickups?: number;
  reports?: number;
}

export interface ShopDetailsResponse {
  shop: ShopDetails;
}

export interface ShopDetails {
  id: string;  // Backend returns 'id' field (not '_id')
  _id?: string;  // For backward compatibility
  name: string;
  latitude: number;
  longitude: number;
  pickups?: number;
  reports?: number;
  mobile_number?: string;
  description?: string;
  products: Product[];
  rating?: number;
  review_count?: number;
  cover_image_url?: string;
  cover_image_original_url?: string; // Original full-size image for zoom modal on public page
}

export interface OwnerNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  read: boolean;
  createdAt: string;
  askCount: number;
  answered: boolean;
  answer?: string;
  answeredAt?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  refresh_token?: string;
}

export interface SignupRequest {
  fullName: string;
  email: string;
  city: string;
  password: string;
  role: string;
  mobileNumber?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AddShopRequest {
  name: string;
  rating: number;
  latitude: number;
  longitude: number;
  store: string;
  owner_id: string;
  mobile_number: string;
}

export interface StoreDescriptionResponse {
  phone?: string;
  description?: string;
}

export interface StoreDescriptionRequest {
  description: string;
  phone?: string;
}

export interface MultiShopRouteRequest {
  user_lat: number;
  user_lng: number;
  shop_ids: string[];
}

export interface MultiShopRouteHop {
  shopId: string;
  shopName: string;
  shopLat: number;
  shopLng: number;
  routePolyline?: string;
  durationMins?: number;
  distanceMeters?: number;
  isWalkable?: boolean;
}

export interface MultiShopRouteResponse {
  optimizedHops: MultiShopRouteHop[] | null;
  totalDistance?: number;
  totalDuration?: number;
  totalShops?: number;
}

export interface GoogleAuthRequest {
  token: string;
  role?: string;
}

export interface CustomerLocationUpdate {
  customer_id: string;
  customer_name: string;
  shop_ids: string[];
  latitude: number;
  longitude: number;
  eta?: string;
  distance?: number;
  route_polyline?: string | null;
  accuracy?: number;
  heading?: number | null;
}

export interface IncomingCustomer {
  customer_id: string;
  customer_name: string;
  latitude?: number;
  longitude?: number;
  eta?: string;
  route_polyline?: string;
  heading?: number;
  isStale: boolean;

  // CamelCase aliases for internal use
  customerId?: string;
  customerName?: string;
  routePolyline?: string;
}

export interface IncomingCustomersResponse {
  customers: IncomingCustomer[];
}

// ... existing types
export interface ShopLocationMapData {
  _id: string;
  id?: string;
  name: string;
  latitude: number;
  longitude: number;
}

// --- OWNER PROFILE TYPES ---
export interface CoverUploadUrlResponse {
  upload_url: string;
  cover_url: string;
  expires_in: number;
}

export interface ShopAnalyticsSummary {
  total_views: number;
  total_sales: number;
  conversion_rate: number;
  avg_rating: number;
  total_reviews: number;
  responded_reviews: number;
}

export interface ShopAnalytics {
  period_days: number;
  views_over_time: { date: string; views: number }[];
  sales_over_time: { date: string; sales: number; revenue: number }[];
  summary: ShopAnalyticsSummary;
  top_products: TopProduct[];
}

export interface TopProduct {
  product_name: string;
  sale_count: number;
  view_count: number;
  price: number;
}

export interface ReviewCreate {
  user_id: string;
  user_name: string;
  rating: number;  // 1-5
  comment: string;
  photos: string[];
}

export interface OwnerReview {
  _id: string;
  shop_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  comment: string;
  photos: string[];
  created_at: string;
  owner_response?: {
    text: string;
    created_at: string;
  } | null;
  owner_responded: boolean;
}

export interface OwnerReviewsResponse {
  reviews: OwnerReview[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
  unresponded_count: number;
}

export interface VerificationTier {
  tier: "Bronze" | "Silver" | "Gold" | "Platinum";
  next_tier: string;
  progress_percent: number;
  metrics: {
    pickups: number;
    avg_rating: number;
    total_reviews: number;
    response_rate: number;
  };
  requirements: {
    pickups: { current: number; required: number };
    rating: { current: number; required: number };
    response_rate: { current: number; required: number };
  };
  benefits: string[];
}

export interface RatingSummary {
  average_rating: number;
  total_reviews: number;
  distribution: { [key: number]: number };
}

export interface ReviewsResponse {
  rating_summary: RatingSummary;
  reviews: OwnerReview[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
}

// Alias for backward compatibility
export type ShopReviewsResponse = ReviewsResponse;

export interface PopularProduct {
  _id: string;
  product_name: string;
  price: number;
  unit: string;
  imageUrl: string;
  images: string[];
  category: string;
  isOnSale: boolean;
  salePrice?: number;
  saleDescription?: string;
  saleEndDate?: string;
  popularity_score: number;
}

export interface RecommendedProduct {
  _id: string;
  product_name: string;
  price: number;
  unit: string;
  imageUrl: string;
  images: string[];
  category: string;
  isOnSale: boolean;
  salePrice?: number;
  saleDescription?: string;
  saleEndDate?: string;
}

// --- ADD PRODUCT TYPES ---

export interface UploadAndPredictResponse {
  predicted_name: string;
  temp_image_id: string;
  predicted_category?: string;
  predicted_unit?: string;
  predicted_price?: string;
  original_temp_id?: string;
  catalog_image_url?: string;
  was_catalog_used_by_default?: boolean;
  predicted_confidence?: string;
  alternative_names?: string[];
}

export interface BulkProductItem {
  product_name: string;
  price: number;
  unit: string;
  category: string;
  temp_image_id: string;
  extra_image_ids?: string[];
  skip_extra_bg_removal?: boolean;
}

export interface BulkAddRequest {
  owner_id: string;
  products: BulkProductItem[];
}

export interface ScannedProduct {
  id: string;
  file?: File;
  previewUrl: string;
  predictedName: string;
  predictedCategory: string;
  predictedUnit: string;
  predictedPrice: string;
  tempImageId: string;
  originalTempId?: string;
  wasCatalogUsed?: boolean;
  priceFromAi: boolean;
  aiConfidence?: string;
  alternatives: string[];
  catalogImageUrl?: string;
  isProcessing: boolean;
  extraFiles: File[];
  extraTempIds: string[];
}

export interface GalleryScannedProduct {
  id: string;
  localFile: File;
  localUrl: string;
  predictedName: string;
  predictedCategory: string;
  predictedUnit: string;
  predictedPrice: string;
  bgRemovedUrl?: string;
  originalS3Url?: string;
  catalogImageUrl?: string;
  wasCatalogUsed: boolean;
  aiConfidence?: string;
  alternatives: string[];
  priceFromAi: boolean;
  selectedSide: 'Original' | 'BackgroundRemoved';
  isProcessing: boolean;
  needsCrop: boolean;
  extraFiles: File[];
  extraS3Urls: string[];
}

// Table QR Types
export interface TableQR {
  id: string;
  shop_id: string;
  label: string;
  table_number: number;
  color: string;
  is_active: boolean;
  qr_url: string;
  target_url: string;
  created_at: string;
  scan_count: number;
}

export interface TableQRListResponse {
  tables: TableQR[];
  total: number;
}

export interface TableQRCreateRequest {
  label: string;
  table_number: number;
}

export interface TableQRUpdateRequest {
  label?: string;
  is_active?: boolean;
}