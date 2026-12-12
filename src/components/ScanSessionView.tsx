"use client";
import { money } from "@/lib/format";
import type { useScanSession } from "@/lib/useScanSession";

export default function ScanSessionView({ session, currency }: { session: ReturnType<typeof useScanSession>; currency: string }) {
  const { lines, choices, msg, total, setQty, remove, addHit } = session;
  return (
    <div className="space-y-3">
      {msg && <p className="text-sm text-amber-700 bg-amber-50 rounded p-2">{msg}</p>}
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {choices.map((c) => (
            <button key={c.size} onClick={() => addHit(c)} disabled={c.stock <= 0}
              className="border rounded px-3 py-1 disabled:opacity-40">{c.title} · {c.size} ({c.stock})</button>
          ))}
        </div>
      )}
      {lines.length === 0 && <p className="text-gray-500 text-sm">No items yet. Scan a barcode.</p>}
      {lines.map((l) => (
        <div key={l.product_id + l.size} className="flex items-center gap-3 border-b pb-2">
          <div className="flex-1">
            <p className="font-medium">{l.title} <span className="text-gray-500">· {l.size}</span></p>
            <p className="text-xs text-gray-500">{money(l.price, currency)} · stock {l.stock}</p>
          </div>
          <button className="border w-8 h-8 rounded" onClick={() => setQty(l.product_id, l.size, l.quantity - 1)}>−</button>
          <span className="w-6 text-center">{l.quantity}</span>
          <button className="border w-8 h-8 rounded" onClick={() => setQty(l.product_id, l.size, l.quantity + 1)}>+</button>
          <span className="w-24 text-right">{money(l.price * l.quantity, currency)}</span>
          <button onClick={() => remove(l.product_id, l.size)} aria-label="Remove">✕</button>
        </div>
      ))}
      <div className="flex justify-between text-lg font-bold pt-2"><span>Total</span><span>{money(total, currency)}</span></div>
    </div>
  );
}
