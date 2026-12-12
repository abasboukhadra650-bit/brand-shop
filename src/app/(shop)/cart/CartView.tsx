"use client";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";

interface Quote { subtotal: number; discount: number; shipping: number; total: number }

export default function CartView({ currency, codEnabled }: { currency: string; codEnabled: boolean }) {
  const { lines, setQty, remove } = useCart();
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [f, setF] = useState({ name: "", phone: "", city: "", address: "" });
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [method, setMethod] = useState<"card" | "cod">("card");

  const items = lines.map((l) => ({ product_id: l.product_id, size: l.size, quantity: l.quantity }));
  const key = JSON.stringify(items) + applied;

  useEffect(() => {
    if (!lines.length) { setQuote(null); return; }
    createClient().rpc("quote_cart", { p_items: items, p_promo: applied }).then(({ data, error }) => {
      if (error) setErr(error.message); else { setErr(""); setQuote(data as Quote); }
    });
    // eslint-disable-next-line
  }, [key]);

  async function applyPromo() {
    const { data } = await createClient().rpc("validate_promo", { p_code: promo, p_subtotal: quote?.subtotal ?? 0 });
    const r = Array.isArray(data) ? data[0] : data;
    if (r?.valid) { setApplied(promo); setPromoMsg("Promo applied"); } else { setApplied(""); setPromoMsg("Invalid or expired code"); }
  }
  function locate() {
    navigator.geolocation.getCurrentPosition(
      (p) => setGps({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setErr("Could not get your location."), { enableHighAccuracy: true });
  }
  async function pay() {
    setBusy(true); setErr("");
    const res = await fetch(method === "cod" ? "/api/checkout-cod" : "/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, promo: applied, customer: { ...f, lat: gps?.lat ?? null, lng: gps?.lng ?? null } }) });
    const j = await res.json();
    if (!res.ok) { setErr(j.error ?? "Checkout failed"); setBusy(false); return; }
    (window as any).fbq?.("track", "InitiateCheckout");
    window.location.href = method === "cod" ? `/checkout/cod-success?ref=${encodeURIComponent(j.reference_code)}` : j.url;
  }

  if (!lines.length) return <main className="max-w-3xl mx-auto p-8 text-center">Your cart is empty.</main>;
  const valid = f.name && f.phone && f.city && f.address;
  const inp = "w-full border rounded p-2";
  return (
    <main className="max-w-5xl mx-auto px-4 py-10 grid md:grid-cols-5 gap-8">
      <div className="md:col-span-3 space-y-4">
        <h1 className="text-2xl font-bold">Your Cart</h1>
        {lines.map((l) => (
          <div key={l.product_id + l.size} className="flex gap-3 border-b pb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l.image_url && <img src={l.image_url} alt="" className="w-20 h-20 object-cover rounded" />}
            <div className="flex-1">
              <p className="font-medium">{l.title}</p><p className="text-sm text-gray-600">Size {l.size} · {money(l.price, currency)}</p>
              <div className="flex items-center gap-2 mt-2">
                <button className="border w-8 h-8 rounded" onClick={() => setQty(l.product_id, l.size, l.quantity - 1)}>−</button>
                <span>{l.quantity}</span>
                <button className="border w-8 h-8 rounded" onClick={() => setQty(l.product_id, l.size, l.quantity + 1)}>+</button>
                <button className="ml-4 text-sm underline" onClick={() => remove(l.product_id, l.size)}>Remove</button>
              </div>
            </div>
            <p>{money(l.price * l.quantity, currency)}</p>
          </div>
        ))}
        <div className="flex gap-2"><input className={inp} placeholder="Promo code" value={promo} onChange={(e) => setPromo(e.target.value)} />
          <button onClick={applyPromo} className="border px-4 rounded">Apply</button></div>
        {promoMsg && <p className="text-sm">{promoMsg}</p>}
      </div>
      <div className="md:col-span-2 space-y-3">
        <h2 className="text-xl font-bold">Checkout</h2>
        <input className={inp} placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={inp} placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        <input className={inp} placeholder="City" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
        <textarea className={inp} placeholder="Full address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        <button type="button" onClick={locate} className="border w-full rounded p-2 text-sm">📍 Use My Current Location (GPS)</button>
        {gps && <p className="text-xs text-green-700">Location attached.</p>}
        {quote && (
          <div className="bg-gray-50 rounded p-3 text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(quote.subtotal, currency)}</span></div>
            {quote.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>−{money(quote.discount, currency)}</span></div>}
            <div className="flex justify-between"><span>Shipping</span><span>{quote.shipping === 0 ? "Free" : money(quote.shipping, currency)}</span></div>
            <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total</span><span>{money(quote.total, currency)}</span></div>
          </div>
        )}
        {err && <p className="text-red-600 text-sm">{err}</p>}
        {codEnabled && (
          <div className="space-y-2 text-sm">
            <p className="font-medium">Payment method</p>
            <label className="flex items-center gap-2 border rounded p-2"><input type="radio" checked={method === "card"} onChange={() => setMethod("card")} /> Pay online by card</label>
            <label className="flex items-center gap-2 border rounded p-2"><input type="radio" checked={method === "cod"} onChange={() => setMethod("cod")} /> Cash on Delivery</label>
          </div>
        )}
        <button disabled={!valid || busy || !quote} onClick={pay} className="w-full bg-brand text-white py-3 rounded disabled:opacity-40">
          {busy ? "Please wait..." : method === "cod" ? "Place order (pay on delivery)" : "Pay by Card"}
        </button>
        <p className="text-xs text-gray-500">By ordering you accept our <a className="underline" href="/policies/return">Return &amp; Exchange Policy</a> and <a className="underline" href="/policies/terms">Terms</a>.</p>
      </div>
    </main>
  );
}
