"use client";
import { useEffect } from "react";
import { money } from "@/lib/format";
import type { Order, StoreSettings } from "@/types";

const label = (s: string) => (s === "paid" || s === "paid_cash" || s === "paid_cod" ? "PAID" : s === "cod_pending" ? "TO PAY ON DELIVERY" : s.toUpperCase());

/** ONE consolidated transaction => TWO slips (customer/package + register copy). */
export default function Receipt({ order, settings, autoPrint = false, reprint = false }:
  { order: Order; settings: StoreSettings; autoPrint?: boolean; reprint?: boolean }) {
  useEffect(() => {
    if (autoPrint) { const t = setTimeout(() => window.print(), 300); return () => clearTimeout(t); }
  }, [autoPrint]);

  const c = settings.currency;
  const when = new Date(order.created_at).toLocaleString();
  const units = order.items_json.reduce((a, i) => a + i.quantity, 0);
  const row = "flex justify-between gap-2";

  return (
    <div>
      <button onClick={() => window.print()} className="bg-brand text-white px-4 py-2 rounded mb-4">
        {reprint ? "Reprint Both Slips" : "Print Both Slips"}
      </button>

      <div className="print-area font-mono text-[12px] leading-snug bg-white text-black w-[80mm] border p-3">
        {/* ---------- SLIP 1: CUSTOMER / PACKAGE ---------- */}
        <section className="page-break pb-4">
          <div className="text-center mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {settings.logo_url && <img src={settings.logo_url} alt="" className="h-12 mx-auto mb-1" />}
            <p className="font-bold text-sm">{settings.brand_name}</p>
            {settings.store_address && <p>{settings.store_address}</p>}
            {settings.phone_number && <p>{settings.phone_number}</p>}
          </div>
          <p className={row}><span>Ref</span><b>{order.reference_code}</b></p>
          <p className={row}><span>Date</span><span>{when}</span></p>
          {order.customer_name && <p className={row}><span>Customer</span><span>{order.customer_name}</span></p>}
          {order.channel === "online" && order.address && <p>{order.city}, {order.address}</p>}
          <hr className="my-2 border-dashed border-black" />
          {order.items_json.map((i) => (
            <div key={i.product_id + i.size} className="mb-1">
              <p>{i.title} ({i.size})</p>
              <p className={row}><span>{i.barcode || i.sku || ""}</span></p>
              <p className={row}><span>Qty: {i.quantity} × {money(i.unit_price, c)}</span><span>{money(i.line_total, c)}</span></p>
            </div>
          ))}
          <hr className="my-2 border-dashed border-black" />
          <p className={row}><span>Subtotal</span><span>{money(order.subtotal_amount, c)}</span></p>
          {order.discount_amount > 0 && <p className={row}><span>Discount{order.promo_code ? ` (${order.promo_code})` : ""}</span><span>−{money(order.discount_amount, c)}</span></p>}
          {order.shipping_amount > 0 && <p className={row}><span>Shipping</span><span>{money(order.shipping_amount, c)}</span></p>}
          <p className={`${row} font-bold text-sm mt-1`}><span>TOTAL</span><span>{money(order.total_amount, c)}</span></p>
          <p className="text-center font-bold mt-2 border border-black py-1">{label(order.payment_status)}</p>
          <p className="text-center mt-2">Thank you!</p>
          <p className="text-center text-[10px]">Keep this receipt for returns &amp; exchanges.</p>
        </section>

        {/* ---------- SLIP 2: REGISTER COPY ---------- */}
        <section>
          <p className="text-center font-bold text-sm">REGISTER</p>
          <p className="text-center">{settings.brand_name}</p>
          <hr className="my-2 border-dashed border-black" />
          <p className={row}><span>Ref</span><b>{order.reference_code}</b></p>
          <p className={row}><span>Date</span><span>{when}</span></p>
          <p className={row}><span>Payment</span><b>{order.payment_method.toUpperCase()}</b></p>
          <p className={row}><span>Channel</span><span>{order.channel === "online" ? "ONLINE" : "IN-STORE"}</span></p>
          <hr className="my-2 border-dashed border-black" />
          {order.items_json.map((i) => (<p key={i.product_id + i.size}>{i.quantity}× {i.title} ({i.size})</p>))}
          <p className={`${row} mt-1`}><span>Units: {units}</span><b>{money(order.total_amount, c)}</b></p>
          <hr className="my-2 border-dashed border-black" />
          <p>Register no: ____________</p>
          <p className="mt-2">Filed by: ____________</p>
        </section>
      </div>
    </div>
  );
}
