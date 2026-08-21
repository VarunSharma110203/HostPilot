export type MCPToolResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: { message?: string };
};

async function callMcpTool<T>(server: "food" | "im", tool: string, args: Record<string, unknown>, token: string): Promise<MCPToolResponse<T>> {
  const payload = {
    jsonrpc: "2.0",
    id: `hostpilot-${Date.now()}`,
    method: "tools/call",
    params: { name: tool, arguments: args },
  };

  const response = await fetch(`https://mcp.swiggy.com/${server}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`[Swiggy MCP Error ${server}/${tool}] status: ${response.status}`, body);
    throw new Error(`Swiggy MCP ${server}/${tool} failed (${response.status}): ${body}`);
  }

  const raw = await response.json();
  console.log(`[Swiggy MCP ${server}/${tool}] response:`, JSON.stringify(raw).slice(0, 300));

  // Case 1: Already structured MCPToolResponse { success: boolean, data?: T }
  if (raw && typeof raw === "object" && ("success" in raw || "data" in raw || "error" in raw)) {
    return raw as MCPToolResponse<T>;
  }

  // Case 2: Standard JSON-RPC response { jsonrpc: "2.0", result: { content: [...] } }
  if (raw && typeof raw === "object" && raw.result) {
    const res = raw.result;
    if (Array.isArray(res.content) && res.content[0]?.text) {
      try {
        const parsed = JSON.parse(res.content[0].text);
        if (parsed && typeof parsed === "object") {
          if ("data" in parsed || "success" in parsed) {
            return parsed as MCPToolResponse<T>;
          }
          return { success: true, data: parsed as T };
        }
      } catch {
        return { success: true, data: res.content[0].text as unknown as T };
      }
    }
    if (typeof res === "object") {
      if ("data" in res || "success" in res) {
        return res as MCPToolResponse<T>;
      }
      return { success: true, data: res as T };
    }
  }

  // Case 3: JSON-RPC error
  if (raw && raw.error) {
    return { success: false, error: { message: raw.error.message || "MCP tool call failed" } };
  }

  return { success: true, data: raw as T };
}

export async function getSwiggyAddresses(token: string) {
  return callMcpTool<{ addresses?: Array<{ addressId: string; label?: string; displayText?: string }>; pagination?: { hasMore?: boolean } }>("food", "get_addresses", {}, token);
}

export async function searchSwiggyRestaurants(token: string, addressId: string, query: string) {
  return callMcpTool<{ restaurants?: Array<{ id: string; name: string; rating?: string; etaMinutes?: number; priceEstimate?: number; availabilityStatus?: string }> }>("food", "search_restaurants", { addressId, query }, token);
}

export async function searchSwiggyMenu(
  token: string,
  addressId: string,
  query: string,
  restaurantIdOfAddedItem?: string,
  vegFilter?: number
) {
  return callMcpTool<{
    items?: Array<{
      itemId: string;
      name: string;
      price: number;
      restaurantId: string;
      restaurantName: string;
      variants?: unknown;
      variantsV2?: unknown;
      hasAddons?: boolean;
    }>;
    nextOffset?: number;
  }>("food", "search_menu", { addressId, query, restaurantIdOfAddedItem, vegFilter }, token);
}

export async function searchSwiggyProducts(token: string, addressId: string, query: string) {
  return callMcpTool<{ products?: Array<{ id: string; name: string; qty?: string; available?: boolean; substituteFor?: string }> }>("im", "search_products", { addressId, query }, token);
}

export async function getInstamartCart(token: string) {
  return callMcpTool<{ cart?: unknown; availablePaymentMethods?: string[] }>("im", "get_cart", {}, token);
}

export async function updateInstamartCart(token: string, items: Array<{ name: string; qty: string; productId?: string }>) {
  return callMcpTool<{ cart?: unknown; availablePaymentMethods?: string[] }>("im", "update_cart", { cartItems: items }, token);
}
export async function checkoutInstamart(token: string, addressId: string) {
  return callMcpTool<{ orderId?: string; status?: string; cartTotal?: number; paymentMethod?: string }>("im", "checkout", { addressId, paymentMethod: "Cash" }, token);
}

// ─── Swiggy Food Cart tools ────────────────────────────────────────────────────

export async function getFoodCart(token: string) {
  return callMcpTool<{
    cart?: {
      items?: Array<{ itemId: string; name: string; price: number; qty: number }>;
      totalAmount?: number;
      bill?: { totalAmount?: number };
      restaurantId?: string;
      restaurantName?: string;
    };
    valid_addons?: unknown;
  }>("food", "get_food_cart", {}, token);
}

export async function updateFoodCart(
  token: string,
  restaurantId: string,
  cartItems: Array<{ itemId: string; qty: number; variants?: unknown; variantsV2?: unknown }>,
  addressId: string,
  restaurantName?: string
) {
  return callMcpTool<{
    cart?: {
      items?: Array<{ itemId: string; name: string; price: number; qty: number }>;
      totalAmount?: number;
      bill?: { totalAmount?: number };
      restaurantId?: string;
      restaurantName?: string;
    };
    valid_addons?: unknown;
  }>("food", "update_food_cart", { restaurantId, cartItems, addressId, restaurantName }, token);
}

export async function placeFoodOrder(
  token: string,
  addressId: string,
  paymentMethod: "Cash" | "UPI",
  opts?: { intentApp?: string; generateUPIQR?: boolean; noteToRestaurant?: string }
) {
  return callMcpTool<{
    orderId?: string;
    status?: string;
    totalAmount?: number;
    estimatedDelivery?: string;
    restaurantName?: string;
    deliveryAddress?: string;
    paasId?: string;
    upiIntentUrl?: string;
    bridgeUrl?: string;
    isQrFlow?: boolean;
    pollingIntervalInMs?: number;
  }>("food", "place_food_order", { addressId, paymentMethod, ...opts }, token);
}

export async function getFoodPaymentOptions(token: string) {
  return callMcpTool<{
    paymentMethods?: Array<{ id: string; name: string; type: string }>;
    cashAvailable?: boolean;
  }>("food", "get_payment_options", {}, token);
}

export async function trackFoodOrder(token: string, orderId: string) {
  return callMcpTool<{
    orderId?: string;
    status?: string;
    eta?: string;
    restaurantName?: string;
  }>("food", "track_food_order", { orderId }, token);
}