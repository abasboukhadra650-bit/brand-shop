import { getSettings } from "@/lib/auth";
import CartView from "./CartView";
import type { StoreSettings } from "@/types";
export default async function CartPage() {
  const s = (await getSettings()) as StoreSettings;
  return <CartView currency={s.currency} codEnabled={s.cod_enabled !== false} />;
}
