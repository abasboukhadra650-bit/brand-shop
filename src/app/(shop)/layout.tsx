import Link from "next/link";
import Script from "next/script";
import { getSettings } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import CartLink from "@/components/CartLink";
import { SocialLinks, FloatingWhatsApp } from "@/components/Social";
import type { StoreSettings } from "@/types";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = ((await getSettings()) ?? {}) as StoreSettings;
  const pixel = (s.meta_pixel_id ?? "").replace(/\D/g, "");
  return (
    <CartProvider>
      {pixel && (
        <Script id="meta-pixel" strategy="afterInteractive">{`
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${pixel}');fbq('track','PageView');`}</Script>
      )}
      <header className="border-b sticky top-0 bg-white z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.logo_url && <img src={s.logo_url} alt={s.brand_name} className="h-9 w-auto" />}
            <span>{s.brand_name}</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/#location">Visit us</Link>
            <SocialLinks s={s} />
            <CartLink />
          </nav>
        </div>
      </header>
      <div className="min-h-[70vh]">{children}</div>
      <footer className="border-t bg-brand2 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-3 gap-6 text-sm">
          <div><p className="font-bold">{s.brand_name}</p><p className="text-gray-600">{s.brand_tagline}</p>
            {s.store_address && <p className="mt-2">{s.store_address}</p>}
            {s.phone_number && <p>{s.phone_number}</p>}{s.contact_email && <p>{s.contact_email}</p>}</div>
          <div className="flex flex-col gap-1">
            <Link href="/policies/return">Return &amp; Exchange Policy</Link>
            <Link href="/policies/privacy">Privacy Policy</Link>
            <Link href="/policies/terms">Terms &amp; Conditions</Link></div>
          <SocialLinks s={s} />
        </div>
      </footer>
      <FloatingWhatsApp s={s} />
    </CartProvider>
  );
}
