import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/types";

export async function getProfile(): Promise<Profile | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile) ?? null;
}

/** Use in server pages/actions. Throws redirect if role not allowed. */
export async function requireRole(allowed: Role[]): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.is_active === false || !allowed.includes(profile.role)) redirect("/login?error=forbidden");
  return profile;
}

export async function getSettings() {
  const supabase = createClient();
  const { data } = await supabase.from("store_settings").select("*").eq("id", 1).single();
  return data;
}
