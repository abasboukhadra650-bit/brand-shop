import Link from "next/link";
import { requireRole } from "@/lib/auth";
import SignOut from "@/components/SignOut";

const NAV: [string, string][] = [["/admin", "Overview"], ["/admin/products", "Products"], ["/admin/orders", "Orders"],
  ["/admin/promos", "Promo codes"], ["/admin/staff", "Staff"], ["/admin/settings", "Settings"], ["/admin/logs", "Audit log"], ["/staff", "POS"]];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const p = await requireRole(["admin"]);
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-4">
          <b>Admin</b>
          <nav className="flex flex-wrap gap-4 text-sm flex-1">{NAV.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
          <span className="text-sm text-gray-500">{p.full_name ?? p.email}</span><SignOut />
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-4 py-6">{children}</div>
    </div>
  );
}
