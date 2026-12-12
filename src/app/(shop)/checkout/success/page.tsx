import Stripe from "stripe";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/auth";
import { whatsappLink } from "@/components/Social";
import ClearCart from "@/components/ClearCart";
import type { StoreSettings } from "@/types";

export default async function Success({ searchParams }: { searchParams: { session_id?: string } }) {
  const id = searchParams.session_id;
  if (!id) return <main className="p-8 text-center">Missing session.</main>;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const session = await stripe.checkout.sessions.retrieve(id);
  if (session.payment_status !== "paid") return <main className="p-8 text-center">Payment not completed. <Link href="/cart" className="underline">Back to cart</Link></main>;

  const { data: order } = await createAdminClient().from("orders").select("reference_code,total_amount")
    .eq("payment_reference", String(session.payment_intent)).maybeSingle();
  const s = (await getSettings()) as StoreSettings;
  const wa = order ? whatsappLink(s, `Hello, I have a question about my order ${order.reference_code}`) : null;

  return (
    <main className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <ClearCart />
      <h1 className="text-2xl font-bold">Thank you! Payment received.</h1>
      {order ? (
        <>
          <p>Your order reference:</p>
          <p className="text-3xl font-mono font-bold">{order.reference_code}</p>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-block bg-green-500 text-white px-5 py-2 rounded">Contact us on WhatsApp</a>}
        </>
      ) : <p>We are confirming your order. Refresh this page in a few seconds to see your reference number.</p>}
      <p><Link href="/" className="underline">Continue shopping</Link></p>
    </main>
  );
}
