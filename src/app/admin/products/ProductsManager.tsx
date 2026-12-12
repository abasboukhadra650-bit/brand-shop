"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { logAction } from "@/lib/audit";
import type { Product, SizeVariant } from "@/types";

interface Draft { id?: string; title: string; description: string; price: number; sku: string; image_url: string; is_active: boolean;
  sizes_json: SizeVariant[]; size_guide_json: { size: string; measurements: string }[] }
const blank = (): Draft => ({ title: "", description: "", price: 0, sku: "", image_url: "", is_active: true,
  sizes_json: [{ size: "M", stock: 0, barcode: "" }], size_guide_json: [] });
const gen = () => "2" + Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join("");
const inp = "border rounded p-2 w-full";

export default function ProductsManager({ initial }: { initial: Product[] }) {
  const router = useRouter();
  const [d, setD] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function edit(p: Product) {
    setErr(""); setD({ id: p.id, title: p.title, description: p.description ?? "", price: p.price, sku: p.sku ?? "", image_url: p.image_url ?? "",
      is_active: p.is_active, sizes_json: p.sizes_json, size_guide_json: p.size_guide_json ?? [] });
  }
  async function upload(file: File) {
    const sb = createClient();
    const path = `products/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await sb.storage.from("brand-assets").upload(path, file);
    if (error) { setErr(error.message); return; }
    setD((x) => x && { ...x, image_url: sb.storage.from("brand-assets").getPublicUrl(path).data.publicUrl });
  }
  async function save() {
    if (!d) return;
    const sizes = d.sizes_json.filter((s) => s.size.trim()).map((s) => ({ size: s.size.trim(), stock: Math.max(0, Number(s.stock) || 0), barcode: s.barcode.trim() }));
    if (!d.title.trim() || sizes.length === 0) { setErr("Title and at least one size are required."); return; }
    const mine = sizes.map((s) => s.barcode).filter(Boolean);
    const others = initial.filter((p) => p.id !== d.id).flatMap((p) => p.sizes_json.map((s) => s.barcode));
    if (new Set(mine).size !== mine.length || mine.some((b) => others.includes(b))) { setErr("Duplicate barcode detected."); return; }
    setBusy(true); setErr("");
    const row = { title: d.title.trim(), description: d.description || null, price: Number(d.price), sku: d.sku.trim() || null,
      image_url: d.image_url || null, is_active: d.is_active, sizes_json: sizes, size_guide_json: d.size_guide_json.filter((g) => g.size) };
    const sb = createClient();
    const { error } = d.id ? await sb.from("products").update(row).eq("id", d.id) : await sb.from("products").insert(row);
    setBusy(false);
    if (error) { setErr(error.message); return; }
    await logAction(d.id ? "product_update" : "product_create", { title: row.title, sizes });
    setD(null); router.refresh();
  }
  async function del(p: Product) {
    if (!confirm(`Delete "${p.title}"?`)) return;
    const { error } = await createClient().from("products").delete().eq("id", p.id);
    if (error) { alert(error.message); return; }
    await logAction("product_delete", { title: p.title }); router.refresh();
  }

  if (d) {
    const setSize = (i: number, k: keyof SizeVariant, v: string) =>
      setD({ ...d, sizes_json: d.sizes_json.map((s, j) => (j === i ? { ...s, [k]: k === "stock" ? Number(v) : v } : s)) });
    return (
      <div className="bg-white rounded-lg p-5 space-y-3 max-w-2xl">
        <h1 className="text-xl font-bold">{d.id ? "Edit product" : "New product"}</h1>
        <input className={inp} placeholder="Title" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        <textarea className={inp} placeholder="Description" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <input className={inp} type="number" min={0} step="0.01" placeholder="Price" value={d.price} onChange={(e) => setD({ ...d, price: Number(e.target.value) })} />
          <input className={inp} placeholder="SKU (optional)" value={d.sku} onChange={(e) => setD({ ...d, sku: e.target.value })} />
        </div>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.image_url && <img src={d.image_url} alt="" className="w-16 h-16 object-cover rounded" />}
          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_active} onChange={(e) => setD({ ...d, is_active: e.target.checked })} /> Active (visible in store)</label>
        <h2 className="font-bold pt-2">Sizes, stock &amp; barcodes</h2>
        {d.sizes_json.map((s, i) => (
          <div key={i} className="grid grid-cols-12 gap-2">
            <input className={inp + " col-span-3"} placeholder="Size" value={s.size} onChange={(e) => setSize(i, "size", e.target.value)} />
            <input className={inp + " col-span-2"} type="number" min={0} value={s.stock} onChange={(e) => setSize(i, "stock", e.target.value)} />
            <input className={inp + " col-span-5"} placeholder="Barcode" value={s.barcode} onChange={(e) => setSize(i, "barcode", e.target.value)} />
            <button className="border rounded col-span-1" title="Generate" onClick={() => setSize(i, "barcode", gen())}>⚡</button>
            <button className="border rounded col-span-1" onClick={() => setD({ ...d, sizes_json: d.sizes_json.filter((_, j) => j !== i) })}>✕</button>
          </div>))}
        <button className="border rounded px-3 py-1 text-sm" onClick={() => setD({ ...d, sizes_json: [...d.sizes_json, { size: "", stock: 0, barcode: "" }] })}>+ Add size</button>
        <h2 className="font-bold pt-2">Size guide</h2>
        {d.size_guide_json.map((g, i) => (
          <div key={i} className="grid grid-cols-12 gap-2">
            <input className={inp + " col-span-3"} placeholder="Size" value={g.size} onChange={(e) => setD({ ...d, size_guide_json: d.size_guide_json.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)) })} />
            <input className={inp + " col-span-8"} placeholder="e.g. Chest 96cm · Length 70cm" value={g.measurements} onChange={(e) => setD({ ...d, size_guide_json: d.size_guide_json.map((x, j) => (j === i ? { ...x, measurements: e.target.value } : x)) })} />
            <button className="border rounded col-span-1" onClick={() => setD({ ...d, size_guide_json: d.size_guide_json.filter((_, j) => j !== i) })}>✕</button>
          </div>))}
        <button className="border rounded px-3 py-1 text-sm" onClick={() => setD({ ...d, size_guide_json: [...d.size_guide_json, { size: "", measurements: "" }] })}>+ Add row</button>
        {err && <p className="text-red-600 text-sm">{err}</p>}
        <div className="flex gap-2 pt-2">
          <button disabled={busy} onClick={save} className="bg-black text-white px-5 py-2 rounded">{busy ? "..." : "Save"}</button>
          <button onClick={() => setD(null)} className="border px-5 py-2 rounded">Cancel</button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h1 className="text-xl font-bold">Products</h1>
        <button onClick={() => { setErr(""); setD(blank()); }} className="bg-black text-white px-4 py-2 rounded">+ New product</button></div>
      <div className="bg-white rounded-lg divide-y">
        {initial.map((p) => (
          <div key={p.id} className="p-3 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image_url ? <img src={p.image_url} alt="" className="w-12 h-12 object-cover rounded" /> : <div className="w-12 h-12 bg-gray-100 rounded" />}
            <div className="flex-1"><p className="font-medium">{p.title} {!p.is_active && <span className="text-xs text-gray-500">(hidden)</span>}</p>
              <p className="text-xs text-gray-500">{p.price} · {p.sizes_json.map((s) => `${s.size}:${s.stock}`).join("  ")}</p></div>
            <button className="border px-3 py-1 rounded text-sm" onClick={() => edit(p)}>Edit</button>
            <button className="border px-3 py-1 rounded text-sm text-red-600" onClick={() => del(p)}>Delete</button>
          </div>))}
        {initial.length === 0 && <p className="p-4 text-gray-500">No products yet.</p>}
      </div>
    </div>
  );
}
