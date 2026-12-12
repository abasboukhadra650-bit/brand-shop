import { createClient } from "@/lib/supabase/client";
export const logAction = (action: string, details: object = {}, ref: string | null = null) =>
  createClient().rpc("log_action", { p_ref: ref, p_action: action, p_details: details });
