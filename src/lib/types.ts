export type UserRole = "customer" | "admin" | "partner_workshop";
export type LegalStatus = "road_legal" | "needs_rto_approval" | "off_road_only";
export type ProductStatus = "draft" | "published" | "archived";
export type PaymentMethod = "razorpay" | "cod";
export type PaymentStatus = "pending" | "authorized" | "paid" | "failed" | "refunded";
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "returned"
  | "refunded";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  hsn_default: string;
  gst_rate_default: number;
  install_base_price_paise: number;
  is_denied_category: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  label: string;
  finish: string;
  colour_name: string;
  colour_hex: string;
  mrp_paise: number;
  price_paise: number;
  stock_qty: number;
  weight_grams: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  variant_id: string | null;
  storage_path: string;
  alt_text: string;
  is_real_installed_photo: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  slug: string;
  category_id: string;
  title: string;
  subtitle: string;
  description: string;
  brand_label: string;
  hsn_code: string;
  gst_rate: number;
  legal_status: LegalStatus | null;
  legal_status_note: string;
  legal_status_verified_by: string | null;
  legal_status_verified_at: string | null;
  is_fitment_universal: boolean;
  is_ai_preview_enabled: boolean;
  status: ProductStatus;
  install_required: boolean;
  featured: boolean;
  specs: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface ProductWithDetails extends Product {
  category: Category;
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface PincodeRecord {
  pincode: string;
  city: string;
  district: string;
  state: string;
  cod_allowed: boolean;
  eta_days_min: number;
  eta_days_max: number;
  local_install_hub: boolean;
}

export interface ShippingAddress {
  recipient_name: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
}

export interface CartItemInput {
  variant_id: string;
  qty: number;
}

export interface CartItemResolved {
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_title: string;
  variant_label: string;
  sku: string;
  finish: string;
  image_url: string;
  hsn_code: string;
  gst_rate: number;
  unit_price_paise: number;
  mrp_paise: number;
  stock_qty: number;
  qty: number;
  line_total_paise: number;
  legal_status: LegalStatus | null;
  legal_status_verified_at: string | null;
}

export interface OrderItemSnapshot {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  title_snapshot: string;
  variant_label_snapshot: string;
  sku_snapshot: string;
  hsn_code: string;
  gst_rate: number;
  qty: number;
  unit_price_paise: number;
  line_total_paise: number;
  taxable_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  vehicle_snapshot: Record<string, string> | null;
  fitment_status_snapshot: string;
  fits_or_free_return_eligible: boolean;
}

export interface OrderStatusEvent {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  actor_id: string | null;
  note: string;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_token_hash: string | null;
  guest_email: string;
  guest_phone: string;
  shipping_address: ShippingAddress;
  place_of_supply_state: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  cod_otp_verified_at: string | null;
  status: OrderStatus;
  subtotal_paise: number;
  install_total_paise: number;
  shipping_paise: number;
  discount_paise: number;
  gst_total_paise: number;
  grand_total_paise: number;
  invoice_number: string | null;
  invoice_storage_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderWithDetails extends OrderRecord {
  items: OrderItemSnapshot[];
  events: OrderStatusEvent[];
}

export interface StoreSettings {
  cod_enabled: boolean;
  cod_max_order_paise: number;
  free_shipping_threshold_paise: number;
  flat_shipping_paise: number;
  seller_legal_name: string;
  seller_gstin: string;
  seller_state: string;
  seller_state_code: string;
  seller_address: string;
}
