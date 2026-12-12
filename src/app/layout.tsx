import "./globals.css";
import type { Metadata } from "next";
import { getSettings } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings().catch(() => null);
  return { title: s?.brand_name ?? "Store", description: s?.brand_tagline ?? "" };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings().catch(() => null);
  const style = { "--brand-primary": s?.primary_color ?? "#111111", "--brand-secondary": s?.secondary_color ?? "#f5f5f5" } as React.CSSProperties;
  return (
    <html lang="en">
      <body style={style}>{children}</body>
    </html>
  );
}
