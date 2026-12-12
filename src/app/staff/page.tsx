import { getSettings } from "@/lib/auth";
import PosClient from "./PosClient";
import type { StoreSettings } from "@/types";
export default async function Page() { return <PosClient settings={(await getSettings()) as StoreSettings} />; }
