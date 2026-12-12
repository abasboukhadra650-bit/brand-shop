import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const { data } = await createClient().from("activity_logs").select("*").order("created_at", { ascending: false }).limit(300);
  return (
    <div className="space-y-3"><h1 className="text-xl font-bold">Activity / Audit log</h1>
      <div className="bg-white rounded-lg overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left border-b"><th className="p-2">Time</th><th>Action</th><th>Ref</th><th>Role</th><th>Details</th></tr></thead>
        <tbody>{(data ?? []).map((l) => (<tr key={l.id} className="border-b align-top"><td className="p-2 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td><td>{l.action_type}</td><td>{l.reference_code}</td><td>{l.actor_role}</td><td className="max-w-md break-words">{JSON.stringify(l.details_json)}</td></tr>))}</tbody></table></div></div>
  );
}
