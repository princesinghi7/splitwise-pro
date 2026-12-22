import { NextResponse, type NextRequest } from "next/server";

// Must match AUTH_COOKIE_NAME in the backend. This is only a fast pre-check that
// avoids flashing protected pages to signed-out visitors; the backend still
// verifies the token on every API call.
const AUTH_COOKIE = "splitwise_token";

export function middleware(req: NextRequest) {
  if (!req.cookies.has(AUTH_COOKIE)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/groups/:path*"] };
