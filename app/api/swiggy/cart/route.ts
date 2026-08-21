import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { getInstamartCart, updateInstamartCart } from "@/lib/swiggy-mcp";

export async function GET(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json({ success: false, error: { message: "Swiggy not connected" } }, { status: 401 });
  }

  const cart = await getInstamartCart(token);
  return NextResponse.json(cart);
}

export async function POST(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;

  if (!token) {
    return NextResponse.json({ success: false, error: { message: "Swiggy not connected" } }, { status: 401 });
  }

  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const items = Array.isArray(body.items) ? body.items : [];
  const normalized = items.map((item: any) => ({
    name: String(item.name ?? item.productName ?? item.label ?? "Item"),
    qty: String(item.qty ?? item.quantity ?? "1"),
    productId: item.productId ? String(item.productId) : undefined,
  }));

  const updated = await updateInstamartCart(token, normalized);
  return NextResponse.json(updated);
}
