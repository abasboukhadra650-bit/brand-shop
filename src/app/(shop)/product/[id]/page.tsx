import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/auth";
import BuyBox from "./BuyBox";
import type { Product, StoreSettings } from "@/types";

export default async function ProductPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const s = (await getSettings()) as StoreSettings;
  const { data } = await supabase.from("products").select("*").eq("id", params.id).eq("is_active", true).maybeSingle();
  if (!data) notFound();
  const p = data as Product;
  return (
    <main className="max-w-5xl mx-auto px-4 py-10 grid md:grid-cols-2 gap-8">
      <div className="aspect-square bg-gray-100 rounded overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />}
      </div>
      <BuyBox p={p} currency={s.currency} />
    </main>
  );
}
