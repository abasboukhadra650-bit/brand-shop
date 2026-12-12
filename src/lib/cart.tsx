"use client";
import { createContext, useContext, useEffect, useState } from "react";

export interface CartLine {
  product_id: string; title: string; size: string; price: number;
  image_url: string | null; quantity: number; max: number;
}
interface CartCtx {
  lines: CartLine[]; count: number;
  add: (l: Omit<CartLine, "quantity">, qty?: number) => void;
  setQty: (id: string, size: string, qty: number) => void;
  remove: (id: string, size: string) => void;
  clear: () => void;
}
const Ctx = createContext<CartCtx>(null as unknown as CartCtx);
export const useCart = () => useContext(Ctx);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const r = localStorage.getItem("cart_v1"); if (r) setLines(JSON.parse(r)); } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem("cart_v1", JSON.stringify(lines)); } catch {}
  }, [lines, ready]);

  // Same product + same size => ONE line with incremented quantity
  const add: CartCtx["add"] = (l, qty = 1) =>
    setLines((prev) => {
      const i = prev.findIndex((x) => x.product_id === l.product_id && x.size === l.size);
      if (i >= 0) {
        const c = [...prev];
        c[i] = { ...c[i], max: l.max, quantity: Math.min(c[i].quantity + qty, l.max) };
        return c;
      }
      return [...prev, { ...l, quantity: Math.min(qty, l.max) }];
    });
  const setQty: CartCtx["setQty"] = (id, size, qty) =>
    setLines((p) => p.map((x) => (x.product_id === id && x.size === size ? { ...x, quantity: Math.max(1, Math.min(qty, x.max)) } : x)));
  const remove: CartCtx["remove"] = (id, size) => setLines((p) => p.filter((x) => !(x.product_id === id && x.size === size)));
  const clear = () => setLines([]);
  const count = lines.reduce((a, l) => a + l.quantity, 0);
  return <Ctx.Provider value={{ lines, count, add, setQty, remove, clear }}>{children}</Ctx.Provider>;
}
