"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function SignOut() {
  const r = useRouter();
  return <button className="text-sm underline" onClick={async () => { await createClient().auth.signOut(); r.replace("/login"); r.refresh(); }}>Sign out</button>;
}
