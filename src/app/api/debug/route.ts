import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const out: Record<string, unknown> = {
    hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    hasAnon: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    urlStart: (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").slice(0, 30),
  };
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .single();
    out.brand = data ? (data as { brand_name?: string }).brand_name : null;
    out.dbError = error ? error.message : null;
  } catch (e) {
    out.exception = e instanceof Error ? e.message : String(e);
  }
  return NextResponse.json(out);
}
