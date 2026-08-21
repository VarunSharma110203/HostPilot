import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { getSwiggyAddresses, getFoodCart, updateFoodCart } from "@/lib/swiggy-mcp";

export async function GET(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json(
      { success: false, error: { message: "Swiggy not connected" } },
      { status: 401 }
    );
  }

  try {
    const result = await getFoodCart(token);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[GET /api/swiggy/food-cart error]:", err);
    return NextResponse.json({ success: false, error: { message: err.message || "Failed to get food cart" } }, { status: 500 });
  }
}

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
  const restaurantId = String(body.restaurantId ?? "");
  const restaurantName = body.restaurantName ? String(body.restaurantName) : undefined;
  const rawItems = Array.isArray(body.cartItems) ? body.cartItems : [];

  if (!restaurantId) {
    return NextResponse.json(
      { success: false, error: { message: "restaurantId is required" } },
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

    const cartItems = rawItems.map((item: Record<string, unknown>) => ({
      itemId: String(item.itemId ?? ""),
      qty: Number(item.qty ?? 1),
      ...(item.variants ? { variants: item.variants } : {}),
      ...(item.variantsV2 ? { variantsV2: item.variantsV2 } : {}),
    }));

    const result = await updateFoodCart(token, restaurantId, cartItems, addressId, restaurantName);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[POST /api/swiggy/food-cart error]:", err);
    return NextResponse.json({ success: false, error: { message: err.message || "Failed to update food cart" } }, { status: 500 });
  }
}
