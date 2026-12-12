import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/auth";
import { whatsappLink } from "@/components/Social";
import ClearCart from "@/components/ClearCart";
import { money } from "@/lib/format";
import type { StoreSettings } from "@/types";

export default async function CodSuccess({ searchParams }: { searchParams: { ref?: string } }) {
  const ref = searchParams.ref ?? "";
  // Only the reference and amount are shown (no personal data)
  const { data: order } = await createAdminClient().from("orders").select("reference_code,total_amount")
    .eq("reference_code", ref).eq("payment_method", "cod").maybeSingle();
  const s = (await getSettings()) as StoreSettings;
  if (!order) return <main className="p-8 text-center">Order not found. <Link href="/" className="underline">Home</Link></main>;
  const wa = whatsappLink(s, `Hello, I have a question about my order ${order.reference_code}`);
  return (
    <main className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <ClearCart />
      <h1 className="text-2xl font-bold">Order received!</h1>
      <p>Your order reference:</p>
      <p className="text-3xl font-mono font-bold">{order.reference_code}</p>
      <p>Please prepare <b>{money(order.total_amount, s.currency)}</b> in cash for the delivery person.</p>
      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-block bg-green-500 text-white px-5 py-2 rounded">Contact us on WhatsApp</a>}
      <p className="text-sm"><Link href="/policies/return" className="underline">Return &amp; Exchange Policy</Link></p>
      <p><Link href="/" className="underline">Continue shopping</Link></p>
    </main>
  );
}
