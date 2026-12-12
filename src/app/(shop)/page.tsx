import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/auth";
import { money } from "@/lib/format";
import Location from "@/components/Location";
import type { Product, StoreSettings } from "@/types";

export default async function Home() {
  const supabase = createClient();
  const s = (await getSettings()) as StoreSettings;
  const { data } = await supabase.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false });
  const products = (data ?? []) as Product[];
  return (
    <>
      <section className="bg-brand2 py-12 text-center">
        <h1 className="text-3xl font-bold">{s.brand_name}</h1>
        {s.brand_tagline && <p className="text-gray-600 mt-2">{s.brand_tagline}</p>}
      </section>
      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {products.map((p) => {
            const soldOut = p.sizes_json.every((x) => x.stock <= 0);
            return (
              <Link key={p.id} href={`/product/${p.id}`} className="group block">
                <div className="aspect-square bg-gray-100 rounded overflow-hidden relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition" />}
                  {soldOut && <span className="absolute top-2 left-2 bg-black text-white text-xs px-2 py-1 rounded">Sold Out</span>}
                </div>
                <p className="mt-2 font-medium">{p.title}</p>
                <p className="text-gray-600">{money(p.price, s.currency)}</p>
              </Link>
            );
          })}
        </div>
        {products.length === 0 && <p className="text-center text-gray-500">No products yet.</p>}
      </section>
      <Location s={s} />
    </>
  );
}
