"use client";
import { useEffect, useRef, useState } from "react";

export default function CameraScanner({ onScan, onClose }: { onScan: (code: string) => void; onClose: () => void }) {
  const [err, setErr] = useState("");
  const last = useRef({ code: "", t: 0 });
  const cb = useRef(onScan);
  cb.current = onScan;

  useEffect(() => {
    let cancelled = false;
    let scanner: any = null;
    (async () => {
      const { Html5Qrcode, Html5QrcodeSupportedFormats: F } = await import("html5-qrcode");
      if (cancelled) return;
      scanner = new Html5Qrcode("cam-scanner", {
        verbose: false,
        formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.ITF, F.QR_CODE],
      });
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 260, height: 140 } },
          (text: string) => {
            const n = Date.now();
            if (text === last.current.code && n - last.current.t < 1500) return; // debounce repeats
            last.current = { code: text, t: n };
            navigator.vibrate?.(60);
            cb.current(text);
          },
          () => {}
        );
        if (cancelled) await scanner.stop().catch(() => {});
      } catch {
        setErr("Camera unavailable. Allow camera access (HTTPS required) or use a hardware scanner.");
      }
    })();
    return () => {
      cancelled = true;
      if (scanner?.isScanning) scanner.stop().then(() => scanner.clear()).catch(() => {});
    };
  }, []);

  return (
    <div className="border rounded-lg p-3 bg-black/5">
      <div id="cam-scanner" className="w-full max-w-sm mx-auto" />
      {err && <p className="text-red-600 text-sm mt-2">{err}</p>}
      <button type="button" onClick={onClose} className="mt-2 text-sm underline">Close camera</button>
    </div>
  );
}
