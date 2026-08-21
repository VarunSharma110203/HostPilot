import { NextRequest, NextResponse } from "next/server";
import { getSwiggyAuthCookieNames } from "@/lib/swiggy-auth";
import { getSwiggyAddresses } from "@/lib/swiggy-mcp";

export async function GET(request: NextRequest) {
  const cookieNames = getSwiggyAuthCookieNames();
  const token = request.cookies.get(cookieNames.token)?.value;
  const expiresAt = request.cookies.get(cookieNames.expiresAt)?.value;

  if (!token) {
    return NextResponse.json({ connected: false, reason: "No auth token cookie found" });
  }

  if (expiresAt && Number(expiresAt) < Date.now()) {
    return NextResponse.json({ connected: false, reason: "Token expired" });
  }

  try {
    const addressResp = await getSwiggyAddresses(token);
    const rawData = addressResp.data as any;
    const addresses = rawData?.addresses || (Array.isArray(rawData) ? rawData : []);
    const activeAddress = addresses[0];

    return NextResponse.json({
      connected: true,
      address: activeAddress ? {
        id: activeAddress.addressId || activeAddress.id,
        label: activeAddress.label || "Home",
        displayText: activeAddress.displayText || activeAddress.address || "Saved Swiggy Location",
      } : null,
      addressCount: addresses.length,
      expiresAt: expiresAt ? Number(expiresAt) : null,
    });
  } catch (err: any) {
    // If get_addresses failed with 401, token is invalid
    console.warn("[Swiggy Auth Status Check Failed]:", err.message);
    return NextResponse.json({
      connected: false,
      reason: err.message || "Failed to validate token against Swiggy",
    });
  }
}
