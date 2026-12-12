import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const getStripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const stripe = getStripe();
  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try { event = stripe.webhooks.constructEvent(raw, sig!, process.env.STRIPE_WEBHOOK_SECRET!); }
  catch { return NextResponse.json({ error: "Invalid signature" }, { status: 400 }); }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.payment_status !== "paid") return NextResponse.json({ ok: true });
    const m = s.metadata ?? {};
    let compact = "";
    for (let i = 0; m[`items_${i}`] !== undefined; i++) compact += m[`items_${i}`];
    const items = (JSON.parse(compact) as [string, string, number][]).map(([product_id, size, quantity]) => ({ product_id, size, quantity }));

    const { error } = await createAdminClient().rpc("create_online_order", {
      p_items: items, p_customer_name: m.name, p_phone: m.phone, p_city: m.city, p_address: m.address,
      p_lat: m.lat ? Number(m.lat) : null, p_lng: m.lng ? Number(m.lng) : null,
      p_promo: m.promo ?? "", p_payment_reference: String(s.payment_intent),
    });
    if (error) {
      console.error("create_online_order failed", error.message, s.id);
      return NextResponse.json({ error: error.message }, { status: 500 }); // Stripe will retry
    }
  }
  return NextResponse.json({ received: true });
}
