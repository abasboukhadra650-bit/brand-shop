export type Role = "admin" | "staff";
export interface Profile { id: string; email: string | null; full_name: string | null; role: Role; is_active?: boolean }
export interface SizeVariant { size: string; stock: number; barcode: string }
export interface Product {
  id: string; title: string; description: string | null; price: number; sku: string | null;
  sizes_json: SizeVariant[]; size_guide_json: { size: string; measurements: string }[];
  image_url: string | null; is_active: boolean;
}
export interface OrderItem {
  product_id: string; title: string; size: string; barcode: string | null; sku: string | null;
  quantity: number; unit_price: number; line_total: number;
}
export interface Order {
  id: string; reference_code: string; channel: "online" | "in_store"; payment_method: "card" | "cash" | "cod";
  customer_name: string | null; customer_phone: string | null; city: string | null; address: string | null;
  customer_latitude: number | null; customer_longitude: number | null; items_json: OrderItem[];
  subtotal_amount: number; discount_amount: number; promo_code: string | null; shipping_amount: number;
  total_amount: number; payment_status: string; fulfillment_status: string; created_at: string;
}
export interface StoreSettings {
  brand_name: string; brand_tagline: string | null; logo_url: string | null;
  primary_color: string; secondary_color: string; currency: string;
  phone_number: string | null; contact_email: string | null;
  whatsapp_number: string | null; show_whatsapp: boolean;
  facebook_url: string | null; show_facebook: boolean;
  instagram_url: string | null; show_instagram: boolean;
  shipping_fee: number; free_shipping_threshold: number | null; low_stock_threshold: number; cod_enabled: boolean;
  meta_pixel_id: string | null; store_address: string | null; google_maps_url: string | null;
  latitude: number | null; longitude: number | null; opening_hours: string | null;
  return_policy: string | null; privacy_policy: string | null; terms_conditions: string | null;
}
