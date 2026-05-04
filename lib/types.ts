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
