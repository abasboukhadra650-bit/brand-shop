import Link from "next/link";
import { requireRole } from "@/lib/auth";
import SignOut from "@/components/SignOut";
export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const p = await requireRole(["staff", "admin"]);
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b"><div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-5 text-sm">
        <b>Store</b><Link href="/staff">In-store sale</Link><Link href="/staff/fulfillment">Online orders</Link>
        {p.role === "admin" && <Link href="/admin">← Admin</Link>}
        <span className="flex-1" /><span className="text-gray-500">{p.full_name ?? p.email}</span><SignOut /></div></header>
      <div className="max-w-5xl mx-auto px-4 py-6">{children}</div>
    </div>
  );
}
