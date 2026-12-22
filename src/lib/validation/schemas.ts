import { z } from "zod";

export const pincodeSchema = z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian pincode");

export const phoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s\-()]/g, ""))
  .refine((v) => /^(\+91)?[6-9][0-9]{9}$/.test(v), "Enter a valid 10-digit Indian mobile number");

export const shippingAddressSchema = z.object({
  recipient_name: z.string().trim().min(2, "Full name is required").max(80),
  phone: phoneSchema,
  email: z.string().trim().email("Enter a valid email address").max(120),
  line1: z.string().trim().min(5, "Address line 1 is required").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().min(2, "City is required").max(80),
  district: z.string().trim().max(80).optional().default(""),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: pincodeSchema,
});

export const cartItemInputSchema = z.object({
  variant_id: z.string().min(1),
  qty: z.number().int().min(1).max(10),
});

export const cartItemsArraySchema = z.array(cartItemInputSchema).min(1).max(25);

export const razorpayCreateOrderSchema = z.object({
  items: cartItemsArraySchema,
  address: shippingAddressSchema,
});

export const razorpayVerifySchema = z.object({
  order_number: z.string().min(4).max(40),
  guest_token: z.string().min(10).max(120),
  razorpay_order_id: z.string().min(4).max(100),
  razorpay_payment_id: z.string().min(4).max(100),
  razorpay_signature: z.string().min(10).max(200),
});

export const codOtpRequestSchema = z.object({
  items: cartItemsArraySchema,
  address: shippingAddressSchema,
});

export const codConfirmSchema = z.object({
  items: cartItemsArraySchema,
  address: shippingAddressSchema,
  otp_code: z.string().regex(/^[0-9]{6}$/, "Enter the 6-digit OTP"),
  otp_challenge_id: z.string().min(4).max(80),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(4).max(128),
});

export const productVariantInputSchema = z.object({
  sku: z.string().trim().min(3).max(40).regex(/^[A-Z0-9-]+$/i, "SKU: letters, numbers, hyphens only"),
  label: z.string().trim().min(2).max(60),
  finish: z.string().trim().min(2).max(40),
  colour_name: z.string().trim().min(2).max(40),
  colour_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  mrp_rupees: z.number().positive().max(500_000),
  price_rupees: z.number().positive().max(500_000),
  stock_qty: z.number().int().min(0).max(10_000),
  weight_grams: z.number().int().min(50).max(100_000).optional().default(800),
});

export const adminCreateProductSchema = z.object({
  title: z.string().trim().min(3).max(120),
  subtitle: z.string().trim().max(180).optional().default(""),
  description: z.string().trim().min(10).max(2000),
  category_id: z.string().min(1),
  brand_label: z.string().trim().min(2).max(60).optional().default("ModGrid Curated"),
  hsn_code: z.string().regex(/^[0-9]{4,8}$/, "HSN code must be 4–8 digits"),
  gst_rate: z.number().min(0).max(28),
  legal_status: z.enum(["road_legal", "needs_rto_approval", "off_road_only"]).nullable(),
  legal_status_note: z.string().trim().max(300).optional().default(""),
  is_fitment_universal: z.boolean().optional().default(false),
  install_required: z.boolean().optional().default(false),
  featured: z.boolean().optional().default(false),
  status: z.enum(["draft", "published", "archived"]),
  image_url: z.string().trim().min(1).optional().default("/images/cat-aero.webp"),
  variant: productVariantInputSchema,
});

export const adminUpdateOrderStatusSchema = z.object({
  status: z.enum([
    "placed",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "returned",
    "refunded",
  ]),
  note: z.string().trim().max(240).optional().default(""),
});

export const ALLOWED_ORDER_TRANSITIONS: Readonly<Record<string, string[]>> = {
  placed: ["confirmed", "refunded"],
  confirmed: ["packed", "refunded"],
  packed: ["shipped", "refunded"],
  shipped: ["delivered", "returned"],
  delivered: ["returned", "refunded"],
  returned: ["refunded"],
  refunded: [],
};
