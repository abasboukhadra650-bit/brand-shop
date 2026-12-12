import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const path = req.nextUrl.pathname;
  const toLogin = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  };

  if (!user) return toLogin();

  const { data: profile } = await supabase.from("profiles").select("role,is_active").eq("id", user.id).single();
  const role = profile?.is_active === false ? null : profile?.role;

  if (path.startsWith("/admin") && role !== "admin") {
    const url = req.nextUrl.clone();
    url.pathname = role === "staff" ? "/staff" : "/login";
    return NextResponse.redirect(url);
  }
  if (path.startsWith("/staff") && role !== "staff" && role !== "admin") return toLogin();
  return res;
}

export const config = { matcher: ["/admin/:path*", "/staff/:path*"] };
