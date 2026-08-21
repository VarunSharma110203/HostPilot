import { NextRequest, NextResponse } from "next/server";
import { buildSwiggyAuthorizeUrl, getSwiggyReturnTo } from "@/lib/swiggy-auth";

export async function GET(request: NextRequest) {
  const returnTo = request.nextUrl.searchParams.get("returnTo") ?? getSwiggyReturnTo();
  const { authorizeUrl, verifier, state, clientId } = await buildSwiggyAuthorizeUrl(returnTo);

  const response = NextResponse.redirect(authorizeUrl);
  const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: request.nextUrl.protocol === "https:", path: "/", maxAge: 10 * 60 };
  response.cookies.set("hostpilot_swiggy_state", state, cookieOptions);
  response.cookies.set("hostpilot_swiggy_verifier", verifier, cookieOptions);
  response.cookies.set("hostpilot_swiggy_return_to", returnTo, cookieOptions);
  response.cookies.set("hostpilot_swiggy_client_id", clientId, cookieOptions);
  return response;
}
