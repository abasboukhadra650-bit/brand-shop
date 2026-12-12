import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/auth";
import OrdersManager from "./OrdersManager";
import type { Order, StoreSettings } from "@/types";
export default async function Page() {
  const { data } = await createClient().from("orders").select("*").order("created_at", { ascending: false }).limit(300);
  return <OrdersManager initial={(data ?? []) as Order[]} settings={(await getSettings()) as StoreSettings} />;
}
