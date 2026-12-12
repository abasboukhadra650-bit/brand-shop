"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { logAction } from "@/lib/audit";
import type { StoreSettings } from "@/types";

type K = keyof StoreSettings;
const SECTIONS: { title: string; fields: [K, string, "text" | "number" | "color" | "area" | "toggle" | "bool"?, K?][] }[] = [
  { title: "Store identity", fields: [["brand_name", "Store name"], ["brand_tagline", "Slogan / description"], ["primary_color", "Primary color", "color"], ["secondary_color", "Secondary color", "color"], ["currency", "Currency (e.g. USD, EUR)"]] },
  { title: "Store location", fields: [["store_address", "Physical address"], ["google_maps_url", "Google Maps link"], ["latitude", "Latitude", "number"], ["longitude", "Longitude", "number"], ["opening_hours", "Opening hours", "area"]] },
  { title: "Contact & social (empty or disabled = hidden)", fields: [["phone_number", "Phone"], ["contact_email", "Contact email"],
    ["whatsapp_number", "WhatsApp number (with country code)", "text", "show_whatsapp"], ["facebook_url", "Facebook URL", "text", "show_facebook"], ["instagram_url", "Instagram URL", "text", "show_instagram"]] },
  { title: "Commerce & tracking", fields: [["shipping_fee", "Shipping fee", "number"], ["free_shipping_threshold", "Free shipping threshold", "number"], ["low_stock_threshold", "Low stock threshold", "number"], ["cod_enabled", "Enable Cash on Delivery", "bool"], ["meta_pixel_id", "Meta Pixel ID"]] },
  { title: "Policies", fields: [["return_policy", "Return & Exchange Policy", "area"], ["privacy_policy", "Privacy Policy", "area"], ["terms_conditions", "Terms & Conditions", "area"]] },
];
const inp = "border rounded p-2 w-full";

export default function SettingsForm({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const [s, setS] = useState<StoreSettings>(initial);
  const [msg, setMsg] = useState("");
  const set = (k: K, v: unknown) => setS({ ...s, [k]: v } as StoreSettings);

  async function uploadLogo(file: File) {
    const sb = createClient();
    const path = `logo/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await sb.storage.from("brand-assets").upload(path, file);
    if (error) { setMsg(error.message); return; }
    set("logo_url", sb.storage.from("brand-assets").getPublicUrl(path).data.publicUrl);
  }
  async function save() {
    const num = (v: unknown) => (v === "" || v == null ? null : Number(v));
    const payload = { ...s, latitude: num(s.latitude), longitude: num(s.longitude), free_shipping_threshold: num(s.free_shipping_threshold),
      shipping_fee: Number(s.shipping_fee) || 0, low_stock_threshold: Number(s.low_stock_threshold) || 0, updated_at: new Date().toISOString() };
    const { error } = await createClient().from("store_settings").update(payload).eq("id", 1);
    if (error) { setMsg(error.message); return; }
    await logAction("settings_update", { brand_name: s.brand_name });
    setMsg("Saved ✓"); router.refresh();
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-xl font-bold">Settings</h1>
      <div className="bg-white rounded-lg p-4 space-y-2">
        <h2 className="font-bold">Logo</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.logo_url && <img src={s.logo_url} alt="" className="h-14" />}
        <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
      </div>
      {SECTIONS.map((sec) => (
        <div key={sec.title} className="bg-white rounded-lg p-4 space-y-3">
          <h2 className="font-bold">{sec.title}</h2>
          {sec.fields.map(([k, label, type, toggle]) => (
            <label key={k} className="block text-sm">{label}
              {type === "bool" ? <input type="checkbox" className="ml-2" checked={Boolean(s[k])} onChange={(e) => set(k, e.target.checked)} /> : type === "area" ? <textarea rows={4} className={inp} value={(s[k] as string) ?? ""} onChange={(e) => set(k, e.target.value)} />
                : <div className="flex items-center gap-3"><input className={inp} type={type === "color" ? "color" : type === "number" ? "number" : "text"} step="any"
                    value={(s[k] as string | number | null) ?? ""} onChange={(e) => set(k, e.target.value)} />
                  {toggle && <label className="flex items-center gap-1 whitespace-nowrap"><input type="checkbox" checked={Boolean(s[toggle])} onChange={(e) => set(toggle, e.target.checked)} />Show</label>}</div>}
            </label>))}
        </div>))}
      <div className="flex items-center gap-3"><button onClick={save} className="bg-black text-white px-6 py-2 rounded">Save settings</button><span className="text-sm">{msg}</span></div>
    </div>
  );
}
