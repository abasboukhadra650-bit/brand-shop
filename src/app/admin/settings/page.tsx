import { getSettings } from "@/lib/auth";
import SettingsForm from "./SettingsForm";
import type { StoreSettings } from "@/types";
export default async function Page() { return <SettingsForm initial={(await getSettings()) as StoreSettings} />; }
