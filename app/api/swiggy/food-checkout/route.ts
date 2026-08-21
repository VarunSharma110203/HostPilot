import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import {
  getSwiggyAddresses,
  getFoodCart,
  placeFoodOrder,
  getFoodPaymentOptions,
} from "@/lib/swiggy-mcp";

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
    const options = await getFoodPaymentOptions(token);
    return NextResponse.json(options);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { message: err.message || "Failed to get payment options" } }, { status: 500 });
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
  const paymentMethod = String(body.paymentMethod ?? "") as "Cash" | "UPI";

  if (paymentMethod !== "Cash" && paymentMethod !== "UPI") {
    return NextResponse.json(
      { success: false, error: { message: "paymentMethod must be 'Cash' or 'UPI'" } },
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

    const cartResp = await getFoodCart(token);
    const cartData = cartResp.data as any;
    const cartItems = cartData?.cart?.items || cartData?.items || [];
    if (cartItems.length === 0) {
      return NextResponse.json(
        { success: false, error: { message: "Food cart is empty. Add items before placing an order." } },
        { status: 400 }
      );
    }

    const cartTotal = cartData?.cart?.totalAmount ?? cartData?.cart?.bill?.totalAmount ?? cartData?.totalAmount ?? 0;
    if (typeof cartTotal === "number" && cartTotal >= 1000) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: `Cart total ₹${cartTotal} exceeds the ₹1000 beta limit. Split into smaller orders or use the Swiggy app.`,
          },
        },
        { status: 400 }
      );
    }

    const result = await placeFoodOrder(token, addressId, paymentMethod, {
      intentApp: body.intentApp ? String(body.intentApp) : undefined,
      generateUPIQR: Boolean(body.generateUPIQR),
      noteToRestaurant: body.noteToRestaurant ? String(body.noteToRestaurant) : undefined,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[POST /api/swiggy/food-checkout error]:", err);
    return NextResponse.json({ success: false, error: { message: err.message || "Order placement failed" } }, { status: 500 });
  }
}
