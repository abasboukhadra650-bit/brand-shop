import { createClient } from "@/lib/supabase/server";
import PromosManager from "./PromosManager";
export default async function Page() {
  const { data } = await createClient().from("promo_codes").select("*").order("created_at", { ascending: false });
  return <PromosManager initial={data ?? []} />;
}
