import { NextResponse, type NextRequest } from "next/server";

const OPEN = new Set(["/admin/login", "/admin/setup"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (OPEN.has(pathname) || request.cookies.get("nextpress_session")?.value) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
