export type StockStatus = 'in' | 'low' | 'out';
export type ShelfColor = 'novels' | 'poetry' | 'self_development' | 'english';

export interface Book {
  id: number;
  title_ar: string;
  title_en: string | null;
  slug: string;
  price: string;
  sale_price: string | null;
  final_price: string;
  on_sale: boolean;
  stock_status: StockStatus;
  max_quantity: number;
  cover_url: string | null;
  format: string | null;
  pages: number | null;
  isbn: string | null;
  author_id: number | null;
  author_name: string | null;
  author_name_en?: string | null;
  author_slug: string | null;
  category_id: number | null;
  category_name: string | null;
  category_name_en?: string | null;
  category_slug: string | null;
  shelf_color: ShelfColor | null;
  rating: number | null;
  review_count: number;
  /** Regular price per GCC currency set by the admin, e.g. { SAR: "45.000" }; others are converted from KWD. */
  country_prices?: Record<string, string>;
  /** Sale price per GCC currency, only where below that country's regular price. */
  country_sale_prices?: Record<string, string>;
  is_bestseller?: boolean;
  is_new_arrival?: boolean;
  is_offer?: boolean;
  created_at: string;
  published_year?: number | null;
  /** Design sample shown while the shop has no books yet; not orderable. */
  sample?: boolean;
  /** Badge drawn on sample books (design only). */
  sample_badge?: 'new' | 'best';
}

export interface BookDetail extends Book {
  description: string | null;
  published_year?: number | null;
  /** Two sample pages readers can open ("اقرأ أول صفحة"), and the dark quote banner. */
  sample_page_1_url?: string | null;
  sample_page_2_url?: string | null;
  quote_ar?: string | null;
  quote_en?: string | null;
  quote_image_url?: string | null;
  /** Edition card. */
  publisher?: string | null;
  edition?: string | null;
  dimensions?: string | null;
  language?: string | null;
  tags?: string[];
  is_favourite: boolean;
  related: Book[];
}

export interface Category {
  id: number;
  name_ar: string;
  name_en: string | null;
  slug: string;
  shelf_color: ShelfColor;
  banner_url: string | null;
  book_count: number;
}

export interface Review {
  id: number;
  name: string;
  rating: number;
  body: string | null;
  created_at: string;
  book_title?: string;
  book_title_en?: string | null;
  book_slug?: string;
  helpful_count?: number;
  verified?: boolean;
}

export interface Author {
  id: number;
  name_ar: string;
  name_en: string | null;
  slug: string;
  bio: string | null;
  photo_url: string | null;
  bio_en?: string | null;
  upcoming_title_ar?: string | null;
  upcoming_title_en?: string | null;
  upcoming_note?: string | null;
  upcoming_cover_url?: string | null;
  books: Book[];
  follower_count: number;
  follower_initials?: string[];
  is_following: boolean;
  reviews: Review[];
  rating?: number | null;
  review_count?: number;
}

export interface StoreSettings {
  store_name: string;
  delivery_fee: string;
  free_shipping_threshold: string;
  whatsapp_number: string;
  instagram_url: string;
  governorates: { name: string; areas: string[] }[];
  currency_rates?: Record<string, number> | null;
  delivery_by_area?: boolean;
  /** What a review earns when the admin runs a "Reviewers" coupon; null = the built-in 5% for buyers. */
  review_reward?: CouponOffer | null;
}

export interface CouponOffer { type: 'percent' | 'fixed'; value: string; min_order: string; tiers: CouponTier[] | null; ends_at: string | null }
export type ReviewReward = CouponOffer & { code: string };

/** A home banner set in Admin > Banners: a store book (with optional overrides) or custom content. */
export interface HomeBanner {
  id: number;
  eyebrow_ar: string | null; eyebrow_en: string | null;
  title_ar: string | null; title_en: string | null;
  text_ar: string | null; text_en: string | null;
  image_url: string | null;
  button_ar: string | null; button_en: string | null; link_url: string | null;
  book: (Book & { description: string | null }) | null;
}

export interface Home {
  hero_banners?: HomeBanner[];
  quote_banner?: HomeBanner | null;
  /** Design sample content only (the live API sends banners instead). */
  featured?: (Book & { description: string | null }) | null;
  spotlight?: (Book & { description: string | null }) | null;
  new_arrivals: Book[];
  bestsellers: Book[];
  offers: Book[];
  shelves: (Omit<Category, 'book_count'> & { books: Book[] })[];
}

export interface QuoteLine {
  book_id: number;
  title: string;
  slug: string;
  cover_url: string | null;
  author_name: string | null;
  unit_price: string;
  original_price: string;
  quantity: number;
  line_total: string;
  stock: number;
  available: boolean;
}

export interface Quote {
  lines: QuoteLine[];
  unavailable: { book_id: number; reason: 'not_found' | 'out_of_stock' | 'not_enough_stock'; available: number }[];
  subtotal: string;
  discount: string;
  delivery_fee: string;
  free_shipping_threshold: string;
  total: string;
  coupon: {
    code: string; valid: boolean; reason?: string; min_order?: string; type?: 'percent' | 'fixed';
    /** Spend tiers of a tiered coupon; `tier` is the one the cart reached, `next_tier` the next one up. */
    tiers?: CouponTier[]; tier?: CouponTier | null; next_tier?: (CouponTier & { remaining: string }) | null;
  } | null;
}

export interface Customer {
  id: number;
  name: string | null;
  email: string;
  phone: string | null;
}

export interface Address {
  id: number;
  label: string | null;
  governorate: string;
  area: string;
  block: string;
  street: string;
  avenue: string | null;
  house: string;
  floor: string | null;
  flat: string | null;
  notes: string | null;
  is_default: boolean | number;
}

export type AddressInput = Omit<Address, 'id' | 'is_default'>;

export type OrderStatus = 'pending_payment' | 'payment_failed' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type PaymentMethod = 'knet' | 'cc' | 'apple-pay' | 'google-pay';

export interface OrderSummary {
  id: number;
  number: string;
  invoice_number: string | null;
  status: OrderStatus;
  total: string;
  created_at: string;
  item_count: number;
  cover_url: string | null;
}

export interface Order {
  number: string;
  invoice_number: string | null;
  status: OrderStatus;
  payment_status: string;
  payment_method: string | null;
  subtotal: string;
  discount: string;
  delivery_fee: string;
  total: string;
  refunded_total: string;
  coupon_code: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address: AddressInput | null;
  notes: string | null;
  created_at: string;
  items: { id: number; book_id: number | null; title: string; unit_price: string; quantity: number; line_total: string; cover_url: string | null; slug: string | null }[];
  timeline: { to_status: string; created_at: string }[];
  can_cancel: boolean;
  can_retry_payment: boolean;
}

export interface AuthorSummary {
  id: number;
  name_ar: string;
  name_en?: string | null;
  slug: string;
  photo_url: string | null;
  book_count?: number;
}

export interface CouponTier { min_order: string; value: string }
