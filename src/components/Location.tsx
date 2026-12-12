import type { StoreSettings } from "@/types";
export default function Location({ s }: { s: StoreSettings }) {
  if (!s.store_address && !s.google_maps_url && !(s.latitude && s.longitude)) return null;
  const hasCoords = s.latitude != null && s.longitude != null;
  const maps = s.google_maps_url ||
    (hasCoords ? `https://www.google.com/maps?q=${s.latitude},${s.longitude}` : `https://www.google.com/maps/search/${encodeURIComponent(s.store_address ?? "")}`);
  return (
    <section id="location" className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-6">
      <div>
        <h2 className="text-2xl font-bold mb-3">Our Location / Visit Us</h2>
        {s.store_address && <p className="mb-2">{s.store_address}</p>}
        {s.opening_hours && <p className="whitespace-pre-line text-gray-600 mb-4">{s.opening_hours}</p>}
        <a href={maps} target="_blank" rel="noopener noreferrer" className="inline-block bg-brand text-white px-4 py-2 rounded">Open in Google Maps</a>
      </div>
      {hasCoords && (
        <iframe title="Map" className="w-full h-64 rounded border-0" loading="lazy"
          src={`https://maps.google.com/maps?q=${s.latitude},${s.longitude}&z=15&output=embed`} />
      )}
    </section>
  );
}
