"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { logAction } from "@/lib/audit";

interface Promo { id: string; code: string; discount_type: string; discount_value: number; expires_at: string | null; usage_count: number; is_active: boolean }
const inp = "border rounded p-2";

export default function PromosManager({ initial }: { initial: Promo[] }) {
  const router = useRouter();
  const [f, setF] = useState({ code: "", discount_type: "percentage", discount_value: 10, expires_at: "" });
  const [err, setErr] = useState("");
  const sb = createClient();

  async function create() {
    setErr("");
    const { error } = await sb.from("promo_codes").insert({ code: f.code.trim().toUpperCase(), discount_type: f.discount_type,
      discount_value: Number(f.discount_value), expires_at: f.expires_at ? new Date(f.expires_at + "T23:59:59").toISOString() : null });
    if (error) { setErr(error.message); return; }
    await logAction("promo_create", f); setF({ ...f, code: "" }); router.refresh();
  }
  async function toggle(p: Promo) { await sb.from("promo_codes").update({ is_active: !p.is_active }).eq("id", p.id); await logAction("promo_toggle", { code: p.code, active: !p.is_active }); router.refresh(); }
  async function del(p: Promo) { if (!confirm(`Delete ${p.code}?`)) return; await sb.from("promo_codes").delete().eq("id", p.id); await logAction("promo_delete", { code: p.code }); router.refresh(); }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Promo codes</h1>
      <div className="bg-white rounded-lg p-4 flex flex-wrap gap-2 items-end">
        <input className={inp} placeholder="CODE" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
        <select className={inp} value={f.discount_type} onChange={(e) => setF({ ...f, discount_type: e.target.value })}><option value="percentage">Percentage %</option><option value="fixed">Fixed amount</option></select>
        <input className={inp + " w-24"} type="number" min={1} value={f.discount_value} onChange={(e) => setF({ ...f, discount_value: Number(e.target.value) })} />
        <label className="text-xs">Expires<input className={inp + " block"} type="date" value={f.expires_at} onChange={(e) => setF({ ...f, expires_at: e.target.value })} /></label>
        <button disabled={!f.code.trim()} onClick={create} className="bg-black text-white px-4 py-2 rounded disabled:opacity-40">Create</button>
        {err && <p className="text-red-600 text-sm w-full">{err}</p>}
      </div>
      <div className="bg-white rounded-lg divide-y">
        {initial.map((p) => (
          <div key={p.id} className="p-3 flex items-center gap-3 text-sm">
            <b className="w-32">{p.code}</b>
            <span className="flex-1">{p.discount_type === "percentage" ? `${p.discount_value}%` : p.discount_value} · used {p.usage_count}× · {p.expires_at ? "expires " + new Date(p.expires_at).toLocaleDateString() : "no expiry"}</span>
            <button className="border px-3 py-1 rounded" onClick={() => toggle(p)}>{p.is_active ? "Disable" : "Enable"}</button>
            <button className="border px-3 py-1 rounded text-red-600" onClick={() => del(p)}>Delete</button>
          </div>))}
      </div>
    </div>
  );
}
