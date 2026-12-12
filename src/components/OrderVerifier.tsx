"use client";
import { useEffect, useState } from "react";
import ScannerInput from "./ScannerInput";
import type { OrderItem } from "@/types";

/** Scan items to verify a packed order against its consolidated order lines. */
export default function OrderVerifier({ items, onComplete }: { items: OrderItem[]; onComplete?: (ok: boolean) => void }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState("");
  const key = (i: OrderItem) => i.product_id + "|" + i.size;
  const allOk = items.every((i) => (counts[key(i)] ?? 0) >= i.quantity);

  useEffect(() => { onComplete?.(allOk); /* eslint-disable-next-line */ }, [allOk]);

  function onScan(code: string) {
    const c = code.trim();
    const matches = items.filter((i) => i.barcode === c || i.sku === c);
    if (matches.length === 0) { setMsg(`"${c}" is NOT in this order`); return; }
    const target = matches.find((i) => (counts[key(i)] ?? 0) < i.quantity);
    if (!target) { setMsg("Already fully scanned. Extra unit?"); return; }
    setMsg("");
    setCounts((p) => ({ ...p, [key(target)]: (p[key(target)] ?? 0) + 1 }));
  }

  return (
    <div className="space-y-3">
      <ScannerInput onScan={onScan} />
      {msg && <p className="text-sm text-red-600 bg-red-50 rounded p-2">{msg}</p>}
      {items.map((i) => {
        const n = counts[key(i)] ?? 0;
        return (
          <div key={key(i)} className={`flex justify-between border rounded p-2 ${n >= i.quantity ? "bg-green-50 border-green-400" : ""}`}>
            <span>{i.title} · {i.size}</span><b>{n}/{i.quantity} {n >= i.quantity ? "✓" : ""}</b>
          </div>
        );
      })}
      {allOk && <p className="text-green-700 font-bold">All items verified ✓</p>}
    </div>
  );
}
