import { createClient } from "@/lib/supabase/server";
import ProductsManager from "./ProductsManager";
import type { Product } from "@/types";
export default async function Page() {
  const { data } = await createClient().from("products").select("*").order("created_at", { ascending: false });
  return <ProductsManager initial={(data ?? []) as Product[]} />;
}
