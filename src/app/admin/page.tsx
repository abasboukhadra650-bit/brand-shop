import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/auth";
import { money } from "@/lib/format";

interface Sum { orders: number; revenue: number; card_total: number; cash_total: number; cod_total: number; discounts: number }

export default async function AdminHome() {
  const sb = createClient();
  const s = await getSettings();
  const now = new Date();
  const day = new Date(now); day.setHours(0, 0, 0, 0);
  const month = new Date(now.getTime() - 30 * 864e5);
  const [today, m30, low] = await Promise.all([
    sb.rpc("financial_summary", { p_from: day.toISOString(), p_to: now.toISOString() }),
    sb.rpc("financial_summary", { p_from: month.toISOString(), p_to: now.toISOString() }),
    sb.rpc("low_stock_alerts"),
  ]);
  const card = (title: string, d: Sum | null) => (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <h2 className="font-bold mb-2">{title}</h2>
      {d ? (<dl className="grid grid-cols-2 gap-y-1 text-sm">
        <dt>Orders</dt><dd className="text-right">{d.orders}</dd>
        <dt>Net sales</dt><dd className="text-right font-bold">{money(d.revenue, s.currency)}</dd>
        <dt>Card</dt><dd className="text-right">{money(d.card_total, s.currency)}</dd>
        <dt>Cash (in store)</dt><dd className="text-right">{money(d.cash_total, s.currency)}</dd>
        <dt>Cash on delivery (collected)</dt><dd className="text-right">{money(d.cod_total, s.currency)}</dd>
        <dt>Discounts given</dt><dd className="text-right">{money(d.discounts, s.currency)}</dd>
      </dl>) : <p className="text-sm text-red-600">Unavailable</p>}
    </div>
  );
  const alerts = (low.data ?? []) as { product_id: string; title: string; size: string; stock: number }[];
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">{card("Today", today.data as Sum)}{card("Last 30 days", m30.data as Sum)}</div>
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h2 className="font-bold mb-2">Low stock alerts (≤ {s.low_stock_threshold})</h2>
        {alerts.length === 0 ? <p className="text-sm text-gray-500">All good.</p> : (
          <ul className="text-sm divide-y">{alerts.map((a) => (
            <li key={a.product_id + a.size} className="py-1 flex justify-between"><span>{a.title} · {a.size}</span>
              <b className={a.stock === 0 ? "text-red-600" : "text-amber-600"}>{a.stock}</b></li>))}</ul>)}
      </div>
    </div>
  );
}
