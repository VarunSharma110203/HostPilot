import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { getSwiggyAddresses, searchSwiggyRestaurants } from "@/lib/swiggy-mcp";

export async function POST(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json({ success: false, error: { message: "Swiggy not connected" } }, { status: 401 });
  }

  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const query = String(body.query ?? "");

  try {
    const addresses = await getSwiggyAddresses(token);
    const rawAddr = addresses.data as any;
    const addrList = rawAddr?.addresses || (Array.isArray(rawAddr) ? rawAddr : []);
    const addressId = addrList[0]?.addressId || addrList[0]?.id;

    if (!addressId) {
      return NextResponse.json({ success: false, error: { message: "No saved Swiggy address found" } }, { status: 400 });
    }

    const restaurants = await searchSwiggyRestaurants(token, addressId, query);
    return NextResponse.json(restaurants);
  } catch (err: any) {
    console.error("[POST /api/swiggy/restaurants error]:", err);
    return NextResponse.json({ success: false, error: { message: err.message || "Failed to search restaurants" } }, { status: 500 });
  }
}
