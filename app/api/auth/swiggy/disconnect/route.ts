import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";

export async function POST(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const response = NextResponse.json({ success: true, message: "Disconnected from Swiggy" });
  response.cookies.delete(cookieNames.token);
  response.cookies.delete(cookieNames.expiresAt);
  response.cookies.delete(cookieNames.state);
  response.cookies.delete(cookieNames.verifier);
  response.cookies.delete(cookieNames.returnTo);
  return response;
}
