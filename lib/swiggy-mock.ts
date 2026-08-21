/**
 * lib/swiggy-mock.ts
 *
 * Mock implementations of ISwiggyFoodService and IInstamartService.
 * When real Swiggy MCP access arrives, create lib/swiggy-mcp.ts that satisfies
 * the same interfaces and swap the imports in components/OrderCard.tsx and
 * components/InstamartCart.tsx. Nothing else in the app needs to change.
 *
 * MCP endpoints (future):
 *   Food:       https://mcp.swiggy.com/food
 *   Instamart:  https://mcp.swiggy.com/im
 * Auth: OAuth 2.1 with PKCE — see IMPLEMENTATION_CHECKLIST.md Phase 5A
 */

import { IInstamartService, ISwiggyFoodService, InstamartProduct, MenuItem, RestaurantOption } from "./types";

// ─── Food service mock ────────────────────────────────────────────────────────

const RESTAURANT_POOL: Record<string, RestaurantOption[]> = {
  strong: [
    { id: "r1", name: "Marwar Bhoj", rating: "4.5", etaMinutes: 32, priceEstimate: 0, open: true },
    { id: "r2", name: "Rajasthani Rasoi", rating: "4.4", etaMinutes: 28, priceEstimate: 0, open: true },
    { id: "r3", name: "Thali Junction", rating: "4.2", etaMinutes: 38, priceEstimate: 0, open: true },
  ],
  weak: [
    { id: "r4", name: "Tandoor Express", rating: "4.6", etaMinutes: 25, priceEstimate: 0, open: true },
    { id: "r5", name: "Punjabi Angithi", rating: "4.4", etaMinutes: 31, priceEstimate: 0, open: true },
    { id: "r6", name: "North Feast", rating: "4.1", etaMinutes: 35, priceEstimate: 0, open: true },
  ],
};

class SwiggyFoodMock implements ISwiggyFoodService {
  async searchRestaurants(item: MenuItem, guestCount: number): Promise<RestaurantOption[]> {
    // Simulate network delay
    await new Promise((r) => setTimeout(r, 80));
    const pool = item.culturalFit === "weak" ? RESTAURANT_POOL.weak : RESTAURANT_POOL.strong;
    const multiplier = Math.max(0.65, guestCount / 10);
    return pool.map((r, i) => ({
      ...r,
      priceEstimate: Math.max(100, Math.round((item.swiggyEstimate - i * 60) * multiplier)),
    }));
  }
}

// ─── Instamart service mock ───────────────────────────────────────────────────

const SUBSTITUTES: Record<string, string> = {
  "raw mango": "amchur powder",
  "jaljeera powder": "chaat masala",
  "ker sangri mix": "sun-dried vegetables",
  rabri: "condensed milk",
};

class InstamartMock implements IInstamartService {
  async searchProducts(ingredientNames: string[]): Promise<InstamartProduct[]> {
    await new Promise((r) => setTimeout(r, 60));
    return ingredientNames.map((name) => {
      const lower = name.toLowerCase();
      const unavailable = Object.keys(SUBSTITUTES).some((k) => lower.includes(k));
      return {
        id: `im-${lower.replace(/\s+/g, "-")}`,
        name,
        qty: "",
        available: !unavailable,
        substituteFor: unavailable
          ? Object.entries(SUBSTITUTES).find(([k]) => lower.includes(k))?.[1]
          : undefined,
      };
    });
  }
}

// ─── Singleton exports (swap these for real MCP clients when access arrives) ──
export const swiggyFood: ISwiggyFoodService = new SwiggyFoodMock();
export const instamart: IInstamartService = new InstamartMock();
