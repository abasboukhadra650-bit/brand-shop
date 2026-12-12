"use client";
import { useEffect, useRef } from "react";

/** USB / Bluetooth "keyboard wedge" scanners type the code very fast then press Enter.
 *  Ignored while the user is typing in an input/textarea. */
export function useBarcodeWedge(onScan: (code: string) => void, enabled = true) {
  const buf = useRef("");
  const last = useRef(0);
  const cb = useRef(onScan);
  cb.current = onScan;

  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const now = Date.now();
      if (now - last.current > 100) buf.current = ""; // human typing is slower than a scanner
      last.current = now;
      if (e.key === "Enter") {
        if (buf.current.length >= 3) { e.preventDefault(); cb.current(buf.current); }
        buf.current = "";
        return;
      }
      if (e.key.length === 1) buf.current += e.key;
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [enabled]);
}
