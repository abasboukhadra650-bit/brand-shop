import { createClient } from "@/lib/supabase/server";
import StaffManager, { type StaffRow } from "./StaffManager";
export default async function Page() {
  const { data } = await createClient().from("profiles").select("id,email,full_name,is_active,staff_details(*)").eq("role", "staff").order("created_at", { ascending: false });
  return <StaffManager initial={(data ?? []) as unknown as StaffRow[]} />;
}
