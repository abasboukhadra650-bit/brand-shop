import type { StoreSettings } from "@/types";
import { digits } from "@/lib/format";

const cls = "w-6 h-6";
const Fb = () => <svg className={cls} viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 22v-8h2.7l.5-3.2h-3.2V8.7c0-.9.4-1.7 1.8-1.7h1.5V4.2S15.5 4 14.3 4C11.8 4 10.3 5.5 10.3 8.3v2.5H7.5V14h2.8v8h3.2z"/></svg>;
const Ig = () => <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>;
export const WaIcon = () => <svg className={cls} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.300 2.4 1.5.3.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>;

export function whatsappLink(s: Pick<StoreSettings, "whatsapp_number">, text?: string) {
  const n = digits(s.whatsapp_number);
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Empty link or disabled toggle => icon hidden automatically */
export function SocialLinks({ s }: { s: StoreSettings }) {
  const wa = s.show_whatsapp ? whatsappLink(s) : null;
  const fb = s.show_facebook && s.facebook_url ? s.facebook_url : null;
  const ig = s.show_instagram && s.instagram_url ? s.instagram_url : null;
  if (!wa && !fb && !ig) return null;
  return (
    <div className="flex gap-3 items-center">
      {fb && <a href={fb} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Fb /></a>}
      {ig && <a href={ig} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Ig /></a>}
      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WaIcon /></a>}
    </div>
  );
}

export function FloatingWhatsApp({ s }: { s: StoreSettings }) {
  const wa = s.show_whatsapp ? whatsappLink(s) : null;
  if (!wa) return null;
  return (
    <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
      className="fixed bottom-4 right-4 z-40 bg-green-500 text-white p-3 rounded-full shadow-lg"><WaIcon /></a>
  );
}
