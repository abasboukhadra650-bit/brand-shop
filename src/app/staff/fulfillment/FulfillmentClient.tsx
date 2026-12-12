"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import OrderVerifier from "@/components/OrderVerifier";
import Receipt from "@/components/Receipt";
import { money } from "@/lib/format";
import type { Order, StoreSettings } from "@/types";

const NEXT: Record<string, string> = { paid_pending_fulfillment: "packed", packed: "shipped", shipped: "delivered" };

export default function FulfillmentClient({ initial, settings }: { initial: Order[]; settings: StoreSettings }) {
  const router = useRouter();
  const [open, setOpen] = useState<{ id: string; mode: "verify" | "print" } | null>(null);
  const [verified, setVerified] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState("");

  async function advance(o: Order) {
    const { error } = await createClient().rpc("advance_fulfillment", { p_ref: o.reference_code, p_status: NEXT[o.fulfillment_status] });
    if (error) setMsg(error.message); else { setMsg(""); setOpen(null); router.refresh(); }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Online orders to fulfil</h1>
      {msg && <p className="text-red-600 text-sm">{msg}</p>}
      {initial.length === 0 && <p className="text-gray-500">No orders waiting.</p>}
      {initial.map((o) => {
        const next = NEXT[o.fulfillment_status];
        const maps = o.customer_latitude != null ? `https://www.google.com/maps?q=${o.customer_latitude},${o.customer_longitude}` : null;
        const needsVerify = next === "packed" && !verified[o.id];
        return (
          <div key={o.id} className="bg-white rounded-lg p-4 space-y-2">
            <div className="flex justify-between"><b>{o.reference_code}</b><span className="text-sm">{o.fulfillment_status}</span></div>
            <p className="text-sm">{o.customer_name} · {o.customer_phone}<br />{o.city}, {o.address} {maps && <a className="underline" href={maps} target="_blank" rel="noopener noreferrer">Open GPS pin</a>}</p>
            {o.items_json.map((i) => <p key={i.product_id + i.size} className="text-sm">{i.quantity}× {i.title} ({i.size})</p>)}
            {o.payment_method === "cod" && <p className="font-bold text-amber-700">Cash on delivery: collect {money(o.total_amount, settings.currency)}</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              {next === "packed" && <button className="border px-3 py-1 rounded text-sm" onClick={() => setOpen(open?.id === o.id && open.mode === "verify" ? null : { id: o.id, mode: "verify" })}>Verify items by scan</button>}
              <button className="border px-3 py-1 rounded text-sm" onClick={() => setOpen(open?.id === o.id && open.mode === "print" ? null : { id: o.id, mode: "print" })}>Print slips</button>
              {next && <button disabled={needsVerify} onClick={() => advance(o)} className="bg-black text-white px-3 py-1 rounded text-sm disabled:opacity-40">Mark {next}</button>}
              {needsVerify && <span className="text-xs text-amber-700 self-center">Verify all items before packing</span>}
            </div>
            {open?.id === o.id && open.mode === "verify" && <OrderVerifier items={o.items_json} onComplete={(ok) => setVerified((v) => (v[o.id] === ok ? v : { ...v, [o.id]: ok }))} />}
            {open?.id === o.id && open.mode === "print" && <Receipt order={o} settings={settings} reprint />}
          </div>);
      })}
    </div>
  );
}
