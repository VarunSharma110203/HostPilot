import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { getSwiggyAddresses, searchSwiggyProducts } from "@/lib/swiggy-mcp";

export async function POST(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json({ success: false, error: { message: "Swiggy not connected" } }, { status: 401 });
  }

  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const query = String(body.query ?? "");

  const addresses = await getSwiggyAddresses(token);
  const addressId = addresses.data?.addresses?.[0]?.addressId;
  if (!addressId) {
    return NextResponse.json({ success: false, error: { message: "No saved Swiggy address found" } }, { status: 400 });
  }

  const products = await searchSwiggyProducts(token, addressId, query);
  return NextResponse.json(products);
}