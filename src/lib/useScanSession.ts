"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface BarcodeHit { product_id: string; title: string; price: number; size: string; stock: number; image_url: string | null; barcode?: string }
export interface SessionLine extends BarcodeHit { quantity: number }

/** ONE sale/order session = ONE reference_code.
 *  Same product + same size scanned again => quantity++ on the same line. */
export function useScanSession() {
  const [lines, setLinesState] = useState<SessionLine[]>([]);
  const ref = useRef<SessionLine[]>([]);
  const [choices, setChoices] = useState<BarcodeHit[]>([]);
  const [msg, setMsg] = useState("");

  const setLines = (l: SessionLine[]) => { ref.current = l; setLinesState(l); };

  function addHit(h: BarcodeHit, qty = 1) {
    setChoices([]);
    if (h.stock <= 0) { setMsg(`${h.title} (${h.size}) is out of stock`); return; }
    const cur = ref.current;
    const i = cur.findIndex((x) => x.product_id === h.product_id && x.size === h.size);
    if (i >= 0) {
      const next = [...cur];
      const q = Math.min(next[i].quantity + qty, h.stock);
      if (q === next[i].quantity) setMsg(`Max stock reached for ${h.title} (${h.size})`); else setMsg("");
      next[i] = { ...next[i], quantity: q, stock: h.stock };
      setLines(next);
    } else {
      setMsg("");
      setLines([...cur, { ...h, quantity: Math.min(qty, h.stock) }]);
    }
  }

  async function addByCode(code: string) {
    const c = code.trim();
    if (!c) return;
    const { data, error } = await createClient().rpc("find_by_barcode", { p_code: c });
    if (error) { setMsg(error.message); return; }
    const hits = (data ?? []) as BarcodeHit[];
    if (hits.length === 0) { setMsg(`No product found for "${c}"`); return; }
    if (hits.length === 1) addHit({ ...hits[0], barcode: c });
    else { setChoices(hits); setMsg("Several sizes match this SKU. Pick one."); }
  }

  const setQty = (id: string, size: string, q: number) =>
    setLines(ref.current.map((x) => (x.product_id === id && x.size === size ? { ...x, quantity: Math.max(1, Math.min(q, x.stock)) } : x)));
  const remove = (id: string, size: string) => setLines(ref.current.filter((x) => !(x.product_id === id && x.size === size)));
  const clear = () => { setLines([]); setChoices([]); setMsg(""); };

  const total = lines.reduce((a, l) => a + l.price * l.quantity, 0);
  /** Payload for rpc("create_instore_sale", { p_items }) */
  const toItems = () => lines.map((l) => ({ product_id: l.product_id, size: l.size, quantity: l.quantity }));

  return { lines, choices, msg, total, addByCode, addHit, setQty, remove, clear, toItems };
}
