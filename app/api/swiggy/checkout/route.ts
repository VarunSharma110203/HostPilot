import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { checkoutInstamart, getSwiggyAddresses, getInstamartCart } from "@/lib/swiggy-mcp";

export async function POST(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json({ success: false, error: { message: "Swiggy not connected" } }, { status: 401 });
  }

  const addressResponse = await getSwiggyAddresses(token);
  const addressId = addressResponse.data?.addresses?.[0]?.addressId;
  if (!addressId) {
    return NextResponse.json({ success: false, error: { message: "No saved Swiggy address found" } }, { status: 400 });
  }

  const cartResponse = await getInstamartCart(token);
  const cartTotal = (cartResponse.data as any)?.cart?.totalAmount ?? (cartResponse.data as any)?.cart?.bill?.totalAmount;
  if (typeof cartTotal === "number" && cartTotal >= 1000) {
    return NextResponse.json({ success: false, error: { message: "Instamart checkout is restricted above ₹1000 in this beta flow" } }, { status: 400 });
  }

  const result = await checkoutInstamart(token, addressId);
  return NextResponse.json(result);
}
