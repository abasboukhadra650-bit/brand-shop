import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/auth";
import FulfillmentClient from "./FulfillmentClient";
import type { Order, StoreSettings } from "@/types";
export default async function Page() {
  const { data } = await createClient().from("orders").select("*").eq("channel", "online").in("payment_status", ["paid", "cod_pending"])
    .in("fulfillment_status", ["paid_pending_fulfillment", "packed", "shipped"]).order("created_at", { ascending: true });
  return <FulfillmentClient initial={(data ?? []) as Order[]} settings={(await getSettings()) as StoreSettings} />;
}
