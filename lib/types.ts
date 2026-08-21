export type MealType = "Lunch" | "Dinner" | "Brunch" | "High Tea";
export type DietMode = "Veg" | "Non-veg" | "Mixed";
export type Decision = "order" | "cook";
export type Category =
  | "Drinks"
  | "Starters"
  | "Mains"
  | "Breads"
  | "Desserts"
  | "Extras";

export type PlanStatus = "draft" | "finalised" | "ordered" | "completed";

export type PartyProfile = {
  guestCount: number;
  cuisine: string;
  dietMode: DietMode;
  mealType: MealType;
  theme: string;
  culture: string;
  description: string;
  budget: number;
  jainGuests: number;
  glutenFreeGuests: number;
  coHosts: number;
  partyTime: string;
  partyDate: string;
  weather: "Hot" | "Rainy" | "Pleasant";
};

export type MenuItem = {
  id: string;
  category: Category;
  name: string;
  description: string;
  spice: "Mild" | "Medium" | "Hot";
  veg: boolean;
  jain: "safe" | "modifiable" | "unsafe";
  glutenFree: "safe" | "modifiable" | "unsafe";
  culturalFit: "strong" | "ok" | "weak";
  cookMinutes: number;
  orderAvailability: number;
  budgetTier: "budget" | "standard" | "premium";
  decision: Decision;
  selected: boolean;
  swiggyEstimate: number;
  instamartEstimate: number;
};

export type MenuPlan = Record<Category, MenuItem[]>;

export type BudgetSummary = {
  food: number;
  groceries: number;
  total: number;
  perGuest: number;
  status: "under" | "near" | "over";
};

export type TimelineTask = {
  time: string;
  title: string;
  detail: string;
  kind: "prep" | "cook" | "order" | "serve";
};

// ─── Multi-event plan ─────────────────────────────────────────────────────────

export type EventPlan = {
  id: string;
  name: string;
  emoji: string;
  status: PlanStatus;
  profile: PartyProfile;
  menu: MenuPlan;
  pantry: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
};

// ─── Swiggy MCP service interfaces ───────────────────────────────────────────
// These are the contracts that mock implementations satisfy today.
// When real MCP access arrives, swap the implementation in lib/swiggy-mock.ts
// with lib/swiggy-mcp.ts — the rest of the app stays untouched.

export type RestaurantOption = {
  id: string;
  name: string;
  rating: string;
  etaMinutes: number;
  priceEstimate: number;
  open: boolean;
};

export type InstamartProduct = {
  id: string;
  name: string;
  qty: string;
  available: boolean;
  substituteFor?: string;
};

export interface ISwiggyFoodService {
  searchRestaurants(item: MenuItem, guestCount: number): Promise<RestaurantOption[]>;
  // Phase 5A: add_food_cart, place_food_order, track_food_order when MCP ready
}

export interface IInstamartService {
  searchProducts(ingredients: string[]): Promise<InstamartProduct[]>;
  // Phase 5B: update_cart, checkout, track_order when MCP ready
}
