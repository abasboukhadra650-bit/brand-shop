import { notFound } from "next/navigation";
import { getSettings } from "@/lib/auth";
import type { StoreSettings } from "@/types";

const MAP = {
  return: ["Return & Exchange Policy", "return_policy"],
  privacy: ["Privacy Policy", "privacy_policy"],
  terms: ["Terms & Conditions", "terms_conditions"],
} as const;

export default async function Policy({ params }: { params: { slug: string } }) {
  const m = MAP[params.slug as keyof typeof MAP];
  if (!m) notFound();
  const s = (await getSettings()) as StoreSettings;
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-4">{m[0]}</h1>
      <div className="whitespace-pre-line text-gray-800">{s[m[1]] || "This policy has not been published yet."}</div>
    </main>
  );
}
