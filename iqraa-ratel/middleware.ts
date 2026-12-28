import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/admin", "/subscriptions", "/payment", "/live", "/videos", "/account", "/my-courses"];

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;
  const needsAuth = PROTECTED.some((p) => path === p || path.startsWith(p + "/"));

  if (!url || !key) {
    // المتغيرات غير مضبوطة: أغلق المسارات المحمية بدلاً من فتحها
    if (needsAuth) return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();

  if (needsAuth && !user) {
    // نحتفظ بمعاملات الرابط (مثل ?package= في صفحة الدفع) حتى لا يضيع الاختيار بعد تسجيل الدخول.
    const target = `${path}${request.nextUrl.search}`;
    const redirect = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(target)}`, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  if (user && (path === "/login" || path === "/signup")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|pattern.svg|robots.txt|sitemap.xml).*)"],
};
