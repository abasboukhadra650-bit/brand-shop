import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Best-effort anti-spam (per server instance). Add a CAPTCHA if you get abuse.
const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= 5) return NextResponse.json({ error: "Too many orders. Please try again later." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const { items, promo, customer } = await req.json();
  if (!Array.isArray(items) || !items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  const c = customer ?? {};
  if (!c.name?.trim() || !c.city?.trim() || !c.address?.trim() || String(c.phone ?? "").replace(/\D/g, "").length < 8)
    return NextResponse.json({ error: "Please enter a valid name, phone, city and address." }, { status: 400 });

  const clean = items.map((i: any) => ({ product_id: String(i.product_id), size: String(i.size), quantity: Math.max(1, parseInt(i.quantity) || 1) }));
  if (clean.reduce((a: number, i: any) => a + i.quantity, 0) > 20)
    return NextResponse.json({ error: "Maximum 20 items per order." }, { status: 400 });

  const { data, error } = await createAdminClient().rpc("create_cod_order", {
    p_items: clean, p_customer_name: c.name.trim(), p_phone: String(c.phone).trim(), p_city: c.city.trim(),
    p_address: String(c.address).trim().slice(0, 500), p_lat: c.lat ?? null, p_lng: c.lng ?? null, p_promo: promo ?? "",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: error.message.includes("stock") ? 409 : 400 });
  return NextResponse.json({ reference_code: (data as any).reference_code });
}
