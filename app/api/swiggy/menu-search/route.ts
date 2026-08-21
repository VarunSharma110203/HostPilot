import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { getSwiggyAddresses, searchSwiggyMenu } from "@/lib/swiggy-mcp";

export async function POST(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json(
      { success: false, error: { message: "Swiggy not connected" } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const query = String(body.query ?? "");
  const restaurantId = body.restaurantId ? String(body.restaurantId) : undefined;
  const vegFilter = typeof body.vegFilter === "number" ? body.vegFilter : undefined;

  if (!query) {
    return NextResponse.json(
      { success: false, error: { message: "query is required" } },
      { status: 400 }
    );
  }

  try {
    const addressesResp = await getSwiggyAddresses(token);
    const rawAddr = addressesResp.data as any;
    const addrList = rawAddr?.addresses || (Array.isArray(rawAddr) ? rawAddr : []);
    const addressId = addrList[0]?.addressId || addrList[0]?.id;

    if (!addressId) {
      return NextResponse.json(
        { success: false, error: { message: "No saved Swiggy address found" } },
        { status: 400 }
      );
    }

    const result = await searchSwiggyMenu(token, addressId, query, restaurantId, vegFilter);
    return NextResponse.json({ ...result, addressId });
  } catch (err: any) {
    console.error("[POST /api/swiggy/menu-search error]:", err);
    return NextResponse.json({ success: false, error: { message: err.message || "Failed to search menu" } }, { status: 500 });
  }
}
