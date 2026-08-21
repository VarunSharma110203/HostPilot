import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { exchangeSwiggyCode, getSwiggyAuthCookieNames, getSwiggyRedirectUri } from "@/lib/swiggy-auth";

export async function GET(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const error = request.nextUrl.searchParams.get("error");
  const returnTo = request.cookies.get(cookieNames.returnTo)?.value ?? "/plan";

  if (error) {
    return NextResponse.redirect(new URL(`${returnTo}?swiggy=error&reason=${encodeURIComponent(error)}`, request.url));
  }

  const expectedState = request.cookies.get(cookieNames.state)?.value;
  const verifier = request.cookies.get(cookieNames.verifier)?.value;

  if (!code || !state || !expectedState || !verifier || state !== expectedState) {
    return NextResponse.redirect(new URL(`${returnTo}?swiggy=error&reason=state_mismatch`, request.url));
  }

  try {
    const token = await exchangeSwiggyCode({
      code,
      verifier,
      redirectUri: getSwiggyRedirectUri(),
    });

    const expiresAt = Date.now() + token.expires_in * 1000;
    const response = NextResponse.redirect(new URL(`${returnTo}?swiggy=connected`, request.url));
    const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: true, path: "/", maxAge: token.expires_in };
    response.cookies.set(cookieNames.token, token.access_token, cookieOptions);
    response.cookies.set(cookieNames.expiresAt, String(expiresAt), cookieOptions);
    response.cookies.delete(cookieNames.state);
    response.cookies.delete(cookieNames.verifier);
    response.cookies.delete(cookieNames.returnTo);
    return response;
  } catch (err) {
    const reason = err instanceof Error ? err.message : "token_exchange_failed";
    return NextResponse.redirect(new URL(`${returnTo}?swiggy=error&reason=${encodeURIComponent(reason)}`, request.url));
  }
}
