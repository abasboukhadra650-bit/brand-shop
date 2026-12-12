"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";
import Receipt from "@/components/Receipt";
import type { Order, StoreSettings } from "@/types";

export default function OrdersManager({ initial, settings }: { initial: Order[]; settings: StoreSettings }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Order | null>(null);
  const [msg, setMsg] = useState("");
  const list = initial.filter((o) => !q || o.reference_code.toLowerCase().includes(q.toLowerCase()) || (o.customer_name ?? "").toLowerCase().includes(q.toLowerCase()));
  const c = settings.currency;

  async function advance(o: Order, status: string) {
    const { error } = await createClient().rpc("advance_fulfillment", { p_ref: o.reference_code, p_status: status });
    if (error) setMsg(error.message); else { setSel(null); router.refresh(); }
  }
  async function cancel(o: Order, refund: boolean) {
    const reason = prompt(refund ? "Refund reason?" : "Cancellation reason?");
    if (reason === null) return;
    const { error } = await createClient().rpc("cancel_order", { p_ref: o.reference_code, p_reason: reason, p_refund: refund });
    if (error) setMsg(error.message); else { setSel(null); router.refresh(); }
  }

  if (sel) {
    const live = ["paid", "paid_cash", "cod_pending", "paid_cod"].includes(sel.payment_status);
    const maps = sel.customer_latitude != null ? `https://www.google.com/maps?q=${sel.customer_latitude},${sel.customer_longitude}` : null;
    return (
      <div className="space-y-4">
        <button className="underline text-sm" onClick={() => { setSel(null); setMsg(""); }}>← Back</button>
        <div className="bg-white rounded-lg p-4 space-y-2">
          <h1 className="text-xl font-bold">{sel.reference_code}</h1>
          <p className="text-sm">{sel.channel} · {sel.payment_method} · {sel.payment_status} · {sel.fulfillment_status} · {new Date(sel.created_at).toLocaleString()}</p>
          {sel.customer_name && <p className="text-sm">{sel.customer_name} · {sel.customer_phone} · {sel.city}, {sel.address} {maps && <a className="underline" href={maps} target="_blank" rel="noopener noreferrer">GPS pin</a>}</p>}
          {sel.items_json.map((i) => <p key={i.product_id + i.size} className="text-sm">{i.quantity}× {i.title} ({i.size}) · {money(i.line_total, c)}</p>)}
          <p className="font-bold">Total {money(sel.total_amount, c)}</p>
          {msg && <p className="text-red-600 text-sm">{msg}</p>}
          <div className="flex flex-wrap gap-2 pt-2">
            {sel.channel === "online" && ["paid", "cod_pending", "paid_cod"].includes(sel.payment_status) && ["packed", "shipped", "delivered"].map((s) => (
              <button key={s} className="border px-3 py-1 rounded" onClick={() => advance(sel, s)}>Mark {s}</button>))}
            {live && <button className="border px-3 py-1 rounded text-red-600" onClick={() => cancel(sel, false)}>Cancel + restore stock</button>}
            {live && sel.payment_method !== "cod" && <button className="border px-3 py-1 rounded text-red-600" onClick={() => cancel(sel, true)}>Refund + restore stock</button>}
          </div>
          {sel.payment_status === "cod_pending" && <p className="text-xs text-amber-700">Cash on delivery: payment is recorded when the order is marked delivered. Use Cancel if the customer refuses or the delivery fails (stock is restored).</p>}
          {live && sel.payment_method === "card" && <p className="text-xs text-gray-500">Card refunds must also be issued from your Stripe dashboard; this only updates stock and records.</p>}
        </div>
        <Receipt order={sel} settings={settings} reprint />
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Orders &amp; sales</h1>
      <input className="border rounded p-2 w-full max-w-sm" placeholder="Search reference or customer" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="bg-white rounded-lg divide-y text-sm">
        {list.map((o) => (
          <button key={o.id} onClick={() => setSel(o)} className="w-full text-left p-3 flex gap-3 hover:bg-gray-50">
            <b className="w-36">{o.reference_code}</b><span className="w-20">{o.channel}</span><span className="w-16">{o.payment_method}</span>
            <span className="flex-1">{o.payment_status} / {o.fulfillment_status}</span><b>{money(o.total_amount, c)}</b>
          </button>))}
        {list.length === 0 && <p className="p-4 text-gray-500">Nothing found.</p>}
      </div>
    </div>
  );
}
