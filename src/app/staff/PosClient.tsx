"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useScanSession } from "@/lib/useScanSession";
import ScannerInput from "@/components/ScannerInput";
import ScanSessionView from "@/components/ScanSessionView";
import Receipt from "@/components/Receipt";
import type { Order, Product, StoreSettings } from "@/types";

export default function PosClient({ settings }: { settings: StoreSettings }) {
  const session = useScanSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Order | null>(null);

  const load = () => createClient().from("products").select("*").eq("is_active", true).order("title").then(({ data }) => setProducts((data ?? []) as Product[]));
  useEffect(() => { load(); }, []);

  async function validate() {
    setBusy(true); setErr("");
    const { data, error } = await createClient().rpc("create_instore_sale", { p_items: session.toItems() });
    setBusy(false);
    if (error) { setErr(error.message); load(); return; }
    setDone(data as Order); session.clear(); load();
  }

  if (done) return (
    <div className="space-y-4">
      <p className="text-green-700 font-bold">Sale {done.reference_code} validated (cash) ✓</p>
      <Receipt order={done} settings={settings} autoPrint />
      <button onClick={() => setDone(null)} className="border px-5 py-2 rounded">New sale</button>
    </div>
  );

  const list = products.filter((p) => !q || p.title.toLowerCase().includes(q.toLowerCase()) || (p.sku ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="space-y-3">
        <h1 className="text-xl font-bold">In-store sale (cash)</h1>
        <ScannerInput onScan={session.addByCode} />
        <input className="border rounded p-2 w-full" placeholder="Search product…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="bg-white rounded-lg divide-y max-h-96 overflow-auto">
          {list.map((p) => (
            <div key={p.id} className="p-2"><p className="text-sm font-medium">{p.title}</p>
              <div className="flex flex-wrap gap-1 mt-1">{p.sizes_json.map((s) => (
                <button key={s.size} disabled={s.stock <= 0} className="border rounded px-2 py-1 text-xs disabled:opacity-40"
                  onClick={() => session.addHit({ product_id: p.id, title: p.title, price: p.price, size: s.size, stock: s.stock, image_url: p.image_url, barcode: s.barcode })}>
                  {s.size} ({s.stock})</button>))}</div></div>))}
        </div>
      </div>
      <div className="bg-white rounded-lg p-4 space-y-3 h-fit">
        <ScanSessionView session={session} currency={settings.currency} />
        {err && <p className="text-red-600 text-sm">{err}</p>}
        <button disabled={busy || session.lines.length === 0} onClick={validate} className="w-full bg-black text-white py-3 rounded disabled:opacity-40">{busy ? "..." : "Validate cash sale & print"}</button>
        {session.lines.length > 0 && <button onClick={session.clear} className="w-full border py-2 rounded text-sm">Clear</button>}
      </div>
    </div>
  );
}
