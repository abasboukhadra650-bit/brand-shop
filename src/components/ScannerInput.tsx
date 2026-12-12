"use client";
import { useState } from "react";
import { useBarcodeWedge } from "@/lib/useBarcodeWedge";
import CameraScanner from "./CameraScanner";

/** One entry point for all 3 scan methods: hardware scanner, camera, manual typing. */
export default function ScannerInput({ onScan }: { onScan: (code: string) => void }) {
  const [cam, setCam] = useState(false);
  const [manual, setManual] = useState("");
  useBarcodeWedge(onScan, !cam || true);

  return (
    <div className="space-y-2">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { onScan(manual.trim()); setManual(""); } }}>
        <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Scan or type barcode / SKU, then Enter"
          className="flex-1 border rounded p-2" autoComplete="off" />
        <button className="border px-3 rounded">Add</button>
        <button type="button" onClick={() => setCam((v) => !v)} className="border px-3 rounded">📷</button>
      </form>
      {cam && <CameraScanner onScan={onScan} onClose={() => setCam(false)} />}
      <p className="text-xs text-gray-500">Hardware scanner: just scan, no need to click anywhere.</p>
    </div>
  );
}
