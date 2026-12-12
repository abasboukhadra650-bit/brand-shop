import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import type { Product, StoreSettings } from "@/types";

const getStripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const stripe = getStripe();
  const { items, promo, customer } = await req.json();
  if (!Array.isArray(items) || !items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  if (!customer?.name || !customer?.phone || !customer?.city || !customer?.address)
    return NextResponse.json({ error: "Missing shipping details" }, { status: 400 });

  const supabase = createClient();
  const clean = items.map((i: any) => ({ product_id: String(i.product_id), size: String(i.size), quantity: Math.max(1, parseInt(i.quantity) || 1) }));

  // 1. Price everything on the server (never trust client prices)
  const { data: quote, error } = await supabase.rpc("quote_cart", { p_items: clean, p_promo: promo ?? "" });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // 2. Pre-check stock so we never charge for unavailable items
  const { data: prods } = await supabase.from("products").select("*").in("id", clean.map((c: any) => c.product_id));
  for (const g of quote.items as any[]) {
    const p = (prods as Product[] | null)?.find((x) => x.id === g.product_id);
    const v = p?.sizes_json.find((s) => s.size === g.size);
    if (!v || v.stock < g.quantity) return NextResponse.json({ error: `${g.title} (${g.size}) is not available in that quantity.` }, { status: 409 });
  }

  const { data: st } = await supabase.from("store_settings").select("currency").eq("id", 1).single();
  const currency = ((st as Pick<StoreSettings, "currency">)?.currency ?? "usd").toLowerCase();
  const cents = (n: number) => Math.round(n * 100);
  const site = process.env.NEXT_PUBLIC_SITE_URL!;

  // Metadata is limited to 500 chars/value: split compact items across keys
  const compact = JSON.stringify(clean.map((c: any) => [c.product_id, c.size, c.quantity]));
  const meta: Record<string, string> = {
    name: customer.name, phone: customer.phone, city: customer.city,
    address: String(customer.address).slice(0, 480), promo: promo ?? "",
    lat: customer.lat ?? "", lng: customer.lng ?? "",
  };
  for (let i = 0; i * 450 < compact.length; i++) meta[`items_${i}`] = compact.slice(i * 450, (i + 1) * 450);

  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    line_items: (quote.items as any[]).map((g) => ({
      quantity: g.quantity,
      price_data: { currency, unit_amount: cents(g.unit_price), product_data: { name: `${g.title} (${g.size})` } },
    })),
    metadata: meta,
    payment_intent_data: { metadata: { name: customer.name } },
    success_url: `${site}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/cart`,
  };
  if (quote.discount > 0) {
    const coupon = await stripe.coupons.create({ amount_off: cents(quote.discount), currency, duration: "once", max_redemptions: 1 });
    params.discounts = [{ coupon: coupon.id }];
  }
  if (quote.shipping > 0) {
    params.shipping_options = [{ shipping_rate_data: { type: "fixed_amount", display_name: "Shipping",
      fixed_amount: { amount: cents(quote.shipping), currency } } }];
  }
  const session = await stripe.checkout.sessions.create(params);
  return NextResponse.json({ url: session.url });
}
