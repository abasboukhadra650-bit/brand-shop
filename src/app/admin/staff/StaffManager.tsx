"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createStaff, updateStaff, setStaffActive, resetStaffPassword, deleteStaff, type StaffInput } from "./actions";

interface Details { phone: string | null; cin: string | null; birth_date: string | null; hire_date: string | null; job_title: string | null; city: string | null;
  address: string | null; emergency_contact: string | null; emergency_phone: string | null; notes: string | null }
export interface StaffRow { id: string; email: string | null; full_name: string | null; is_active: boolean; staff_details: Details | Details[] | null }

const blank: StaffInput = { full_name: "", email: "", password: "", phone: "", cin: "", birth_date: "", hire_date: "", job_title: "", city: "", address: "",
  emergency_contact: "", emergency_phone: "", notes: "" };
const inp = "border rounded p-2 w-full";
const genPw = () => Array.from({ length: 10 }, () => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 54)]).join("");
const det = (r: StaffRow): Details | null => (Array.isArray(r.staff_details) ? r.staff_details[0] ?? null : r.staff_details);

export default function StaffManager({ initial }: { initial: StaffRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<{ id?: string; v: StaffInput } | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function open(r?: StaffRow) {
    setMsg("");
    if (!r) { setForm({ v: { ...blank, password: genPw() } }); return; }
    const d = det(r);
    setForm({ id: r.id, v: { ...blank, full_name: r.full_name ?? "", email: r.email ?? "", phone: d?.phone ?? "", cin: d?.cin ?? "", birth_date: d?.birth_date ?? "",
      hire_date: d?.hire_date ?? "", job_title: d?.job_title ?? "", city: d?.city ?? "", address: d?.address ?? "", emergency_contact: d?.emergency_contact ?? "",
      emergency_phone: d?.emergency_phone ?? "", notes: d?.notes ?? "" } });
  }
  async function save() {
    if (!form) return;
    setBusy(true); setMsg("");
    const r = form.id ? await updateStaff(form.id, form.v) : await createStaff(form.v);
    setBusy(false);
    if (r.error) { setMsg(r.error); return; }
    if (!form.id) alert(`Account created.\n\nGive this to the employee:\nLogin page: /login\nEmail: ${form.v.email}\nPassword: ${form.v.password}`);
    setForm(null); router.refresh();
  }
  async function run(p: Promise<{ error?: string }>) { const r = await p; if (r.error) setMsg(r.error); else { setMsg(""); router.refresh(); } }
  async function reset(r: StaffRow) {
    const pw = prompt("New password for this employee (8+ characters):", genPw());
    if (pw) { const res = await resetStaffPassword(r.id, pw); setMsg(res.error ?? `Password changed. New password: ${pw}`); }
  }

  if (form) {
    const set = (k: keyof StaffInput, v: string) => setForm({ ...form, v: { ...form.v, [k]: v } });
    const F = (k: keyof StaffInput, label: string, type = "text", ph = "") => (
      <label className="block text-sm">{label}<input className={inp} type={type} placeholder={ph} value={form.v[k] ?? ""} onChange={(e) => set(k, e.target.value)} /></label>);
    return (
      <div className="bg-white rounded-lg p-5 space-y-3 max-w-2xl">
        <h1 className="text-xl font-bold">{form.id ? "Edit employee" : "New employee"}</h1>
        <h2 className="font-bold text-sm pt-1">Account</h2>
        <div className="grid grid-cols-2 gap-3">
          {F("full_name", "Full name *")}{F("phone", "Phone *", "tel")}
          {form.id ? <label className="block text-sm">Email (login)<input className={inp + " bg-gray-100"} value={form.v.email} disabled /></label> : F("email", "Email (login) *", "email")}
          {!form.id && <label className="block text-sm">Password *<div className="flex gap-1"><input className={inp} value={form.v.password} onChange={(e) => set("password", e.target.value)} />
            <button type="button" className="border rounded px-2" onClick={() => set("password", genPw())}>⚡</button></div></label>}
        </div>
        <h2 className="font-bold text-sm pt-1">Employee file</h2>
        <div className="grid grid-cols-2 gap-3">
          {F("job_title", "Job title")}{F("cin", "National ID (CIN)")}
          {F("birth_date", "Date of birth", "date")}{F("hire_date", "Hire date", "date")}
          {F("city", "City")}{F("address", "Address")}
          {F("emergency_contact", "Emergency contact name")}{F("emergency_phone", "Emergency contact phone", "tel")}
        </div>
        <label className="block text-sm">Private notes (admin only)<textarea rows={3} className={inp} value={form.v.notes} onChange={(e) => set("notes", e.target.value)} /></label>
        {msg && <p className="text-red-600 text-sm">{msg}</p>}
        <div className="flex gap-2"><button disabled={busy} onClick={save} className="bg-black text-white px-5 py-2 rounded">{busy ? "..." : "Save"}</button>
          <button onClick={() => setForm(null)} className="border px-5 py-2 rounded">Cancel</button></div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h1 className="text-xl font-bold">Employees ({initial.length})</h1>
        <button onClick={() => open()} className="bg-black text-white px-4 py-2 rounded">+ New employee</button></div>
      {msg && <p className="text-sm bg-amber-50 rounded p-2 break-words">{msg}</p>}
      <div className="bg-white rounded-lg divide-y text-sm">
        {initial.map((r) => { const d = det(r); return (
          <div key={r.id} className="p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <b>{r.full_name ?? "—"}</b>{d?.job_title && <span className="text-gray-500">· {d.job_title}</span>}
              <span className={`text-xs px-2 py-0.5 rounded ${r.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{r.is_active ? "Active" : "Disabled"}</span>
            </div>
            <p className="text-gray-600">{r.email} · {d?.phone ?? "no phone"}{d?.city ? ` · ${d.city}` : ""}{d?.hire_date ? ` · hired ${d.hire_date}` : ""}</p>
            <div className="flex flex-wrap gap-2">
              <button className="border px-3 py-1 rounded" onClick={() => open(r)}>Edit file</button>
              <button className="border px-3 py-1 rounded" onClick={() => reset(r)}>Reset password</button>
              <button className="border px-3 py-1 rounded" onClick={() => run(setStaffActive(r.id, !r.is_active))}>{r.is_active ? "Disable access" : "Enable access"}</button>
              <button className="border px-3 py-1 rounded text-red-600" onClick={() => { if (confirm("Delete this account permanently?")) run(deleteStaff(r.id)); }}>Delete</button>
            </div>
          </div>); })}
        {initial.length === 0 && <p className="p-4 text-gray-500">No employees yet.</p>}
      </div>
    </div>
  );
}
