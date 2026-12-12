"use server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export interface StaffInput {
  full_name: string; email: string; password?: string; phone: string; cin: string;
  birth_date: string; hire_date: string; job_title: string; city: string; address: string;
  emergency_contact: string; emergency_phone: string; notes: string;
}
type R = { error?: string };

const nn = (v: string) => (v ?? "").trim() || null;
const details = (i: StaffInput) => ({
  phone: i.phone.trim(), cin: nn(i.cin), birth_date: i.birth_date || null, hire_date: i.hire_date || null,
  job_title: nn(i.job_title), city: nn(i.city), address: nn(i.address),
  emergency_contact: nn(i.emergency_contact), emergency_phone: nn(i.emergency_phone), notes: nn(i.notes),
  updated_at: new Date().toISOString(),
});
function validate(i: StaffInput, creating: boolean): string | null {
  if (!i.full_name.trim()) return "Full name is required.";
  if (i.phone.replace(/\D/g, "").length < 8) return "A valid phone number is required.";
  if (creating) {
    if (!/^\S+@\S+\.\S+$/.test(i.email)) return "A valid email is required.";
    if ((i.password ?? "").length < 8) return "Password must be at least 8 characters.";
  }
  return null;
}
const audit = (adminId: string, action: string, d: object) =>
  createAdminClient().from("activity_logs").insert({ action_type: action, actor_id: adminId, actor_role: "admin", details_json: d });

async function staffTarget(id: string, meId: string) {
  const { data } = await createAdminClient().from("profiles").select("id,role,email").eq("id", id).single();
  return data && data.role === "staff" && data.id !== meId ? data : null;
}

export async function createStaff(i: StaffInput): Promise<R> {
  const me = await requireRole(["admin"]);
  const bad = validate(i, true); if (bad) return { error: bad };
  const sb = createAdminClient();
  const { data, error } = await sb.auth.admin.createUser({ email: i.email.trim(), password: i.password!, email_confirm: true, user_metadata: { full_name: i.full_name.trim() } });
  if (error) return { error: error.message };
  const id = data.user.id;
  await sb.from("profiles").update({ role: "staff", full_name: i.full_name.trim(), is_active: true }).eq("id", id);
  const { error: e2 } = await sb.from("staff_details").insert({ user_id: id, ...details(i) });
  if (e2) { await sb.auth.admin.deleteUser(id); return { error: e2.message }; }
  await audit(me.id, "staff_create", { email: i.email, name: i.full_name });
  return {};
}

export async function updateStaff(id: string, i: StaffInput): Promise<R> {
  const me = await requireRole(["admin"]);
  const bad = validate(i, false); if (bad) return { error: bad };
  if (!(await staffTarget(id, me.id))) return { error: "Only staff accounts can be edited." };
  const sb = createAdminClient();
  await sb.from("profiles").update({ full_name: i.full_name.trim() }).eq("id", id);
  const { error } = await sb.from("staff_details").upsert({ user_id: id, ...details(i) });
  if (error) return { error: error.message };
  await audit(me.id, "staff_update", { id, name: i.full_name });
  return {};
}

export async function setStaffActive(id: string, active: boolean): Promise<R> {
  const me = await requireRole(["admin"]);
  const t = await staffTarget(id, me.id);
  if (!t) return { error: "Only staff accounts can be changed." };
  const sb = createAdminClient();
  await sb.from("profiles").update({ is_active: active }).eq("id", id);
  const { error } = await sb.auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  if (error) return { error: error.message };
  await audit(me.id, active ? "staff_enable" : "staff_disable", { email: t.email });
  return {};
}

export async function resetStaffPassword(id: string, password: string): Promise<R> {
  const me = await requireRole(["admin"]);
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  const t = await staffTarget(id, me.id);
  if (!t) return { error: "Only staff accounts can be changed." };
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  if (error) return { error: error.message };
  await audit(me.id, "staff_password_reset", { email: t.email });
  return {};
}

export async function deleteStaff(id: string): Promise<R> {
  const me = await requireRole(["admin"]);
  const t = await staffTarget(id, me.id);
  if (!t) return { error: "Only staff accounts can be removed." };
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  if (error) return { error: error.message };
  await audit(me.id, "staff_delete", { email: t.email });
  return {};
}
