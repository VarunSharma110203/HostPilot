export type MCPToolResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: { message?: string };
};

async function callMcpTool<T>(server: "food" | "im", tool: string, args: Record<string, unknown>, token: string) {
  const response = await fetch(`https://mcp.swiggy.com/${server}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `hostpilot-${Date.now()}`,
      method: "tools/call",
      params: { name: tool, arguments: args },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Swiggy MCP ${server}/${tool} failed (${response.status}): ${body}`);
  }

  return response.json() as Promise<MCPToolResponse<T>>;
}

export async function getSwiggyAddresses(token: string) {
  return callMcpTool<{ addresses?: Array<{ addressId: string; label?: string; displayText?: string }>; pagination?: { hasMore?: boolean } }>("food", "get_addresses", {}, token);
}

export async function searchSwiggyRestaurants(token: string, addressId: string, query: string) {
  return callMcpTool<{ restaurants?: Array<{ id: string; name: string; rating?: string; etaMinutes?: number; priceEstimate?: number; availabilityStatus?: string }> }>("food", "search_restaurants", { addressId, query }, token);
}

export async function searchSwiggyMenu(token: string, addressId: string, query: string, restaurantIdOfAddedItem?: string) {
  return callMcpTool<{ menu?: unknown }>("food", "search_menu", { addressId, query, restaurantIdOfAddedItem }, token);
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