"use client";
import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import type { Product } from "@/types";

export default function BuyBox({ p, currency }: { p: Product; currency: string }) {
  const { add } = useCart();
  const [size, setSize] = useState<string | null>(null);
  const [guide, setGuide] = useState(false);
  const [added, setAdded] = useState(false);
  const sel = p.sizes_json.find((x) => x.size === size);
  const soldOut = p.sizes_json.every((x) => x.stock <= 0);
  const hasGuide = (p.size_guide_json ?? []).length > 0;

  return (
    <div>
      <h1 className="text-2xl font-bold">{p.title}</h1>
      <p className="text-xl mt-1">{money(p.price, currency)}</p>
      {p.description && <p className="mt-4 text-gray-700 whitespace-pre-line">{p.description}</p>}
      {soldOut ? <p className="mt-6 font-bold text-red-600">Sold Out</p> : (
        <>
          <div className="flex items-center justify-between mt-6">
            <p className="font-medium">Size</p>
            {hasGuide && <button onClick={() => setGuide(true)} className="text-sm underline">Size Guide</button>}
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {p.sizes_json.map((x) => {
              const out = x.stock <= 0;
              return (
                <button key={x.size} disabled={out} onClick={() => { setSize(x.size); setAdded(false); }}
                  className={`min-w-14 px-3 py-2 border rounded ${size === x.size ? "bg-brand text-white" : ""} ${out ? "opacity-40 line-through cursor-not-allowed" : ""}`}>
                  {x.size}{out && <span className="block text-[10px] no-underline">Sold Out</span>}
                </button>
              );
            })}
          </div>
          {sel && <p className="text-sm mt-2 text-gray-600">{sel.stock <= 3 ? `Only ${sel.stock} left` : "In stock"}</p>}
          <button disabled={!sel}
            onClick={() => { if (!sel) return; add({ product_id: p.id, title: p.title, size: sel.size, price: p.price, image_url: p.image_url, max: sel.stock }); setAdded(true);
              (window as any).fbq?.("track", "AddToCart", { value: p.price, currency }); }}
            className="mt-5 w-full bg-brand text-white py-3 rounded disabled:opacity-40">Add to Cart</button>
          {added && <p className="mt-2 text-sm">Added. <Link href="/cart" className="underline">View cart</Link></p>}
        </>
      )}
      {guide && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setGuide(false)}>
          <div className="bg-white rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between mb-3"><h2 className="font-bold">Size Guide</h2><button onClick={() => setGuide(false)}>✕</button></div>
            <table className="w-full text-sm"><tbody>
              {p.size_guide_json.map((g) => (<tr key={g.size} className="border-t"><td className="py-2 font-medium">{g.size}</td><td>{g.measurements}</td></tr>))}
            </tbody></table>
          </div>
        </div>
      )}
    </div>
  );
}
