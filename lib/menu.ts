import { BudgetSummary, Category, MenuItem, MenuPlan, PartyProfile, TimelineTask } from "./types";

const categories: Category[] = ["Drinks", "Starters", "Mains", "Breads", "Desserts", "Extras"];

const marwariBase: Record<Category, Omit<MenuItem, "id" | "category" | "selected" | "decision">[]> = {
  Drinks: [
    item("Aam Panna", "Cooling raw mango drink with roasted cumin.", "Mild", true, "safe", "safe", "strong", 20, 8, "budget", 180, 120),
    item("Chaas", "Spiced buttermilk served chilled.", "Mild", true, "modifiable", "safe", "strong", 12, 10, "budget", 140, 90),
    item("Nimbu Pani", "Fresh lime cooler with black salt.", "Mild", true, "safe", "safe", "ok", 10, 12, "budget", 120, 70),
    item("Thandai", "Festive milk drink with nuts and spices.", "Mild", true, "modifiable", "safe", "ok", 25, 6, "standard", 260, 210),
    item("Masala Chai", "Strong tea for rainy or evening parties.", "Mild", true, "modifiable", "safe", "ok", 15, 14, "budget", 120, 100)
  ],
  Starters: [
    item("Mirchi Vada", "Rajasthani chilli fritters with potato filling.", "Hot", true, "unsafe", "unsafe", "strong", 45, 6, "standard", 420, 260),
    item("Dhokla", "Steamed gram flour squares with chutney.", "Mild", true, "modifiable", "unsafe", "ok", 35, 9, "budget", 320, 180),
    item("Paneer Tikka", "Tandoori paneer with peppers and chutney.", "Medium", true, "modifiable", "safe", "weak", 45, 12, "standard", 520, 360),
    item("Aloo Tikki", "Crisp potato patties with chutney.", "Medium", true, "modifiable", "unsafe", "ok", 40, 11, "budget", 360, 190),
    item("Samosa", "Classic spiced potato pastry.", "Medium", true, "unsafe", "unsafe", "ok", 50, 14, "budget", 300, 170)
  ],
  Mains: [
    item("Dal Baati Churma", "Signature Marwari platter with lentils, baked baati, and sweet churma.", "Medium", true, "modifiable", "unsafe", "strong", 110, 4, "standard", 850, 520),
    item("Gatte ki Sabzi", "Gram flour dumplings in spiced yogurt gravy.", "Medium", true, "modifiable", "unsafe", "strong", 70, 6, "standard", 620, 330),
    item("Ker Sangri", "Desert beans and berries with dry spices.", "Medium", true, "safe", "safe", "strong", 55, 3, "premium", 760, 420),
    item("Paneer Lababdar", "Rich paneer curry for mixed-cuisine guests.", "Medium", true, "unsafe", "safe", "weak", 55, 13, "standard", 720, 390),
    item("Lehsuni Dal", "Garlic-heavy dal with tempering.", "Medium", true, "unsafe", "safe", "ok", 60, 8, "budget", 460, 240)
  ],
  Breads: [
    item("Bajra Roti", "Pearl millet flatbread with ghee.", "Mild", true, "safe", "safe", "strong", 45, 4, "budget", 300, 160),
    item("Missi Roti", "Spiced gram flour and wheat roti.", "Mild", true, "modifiable", "unsafe", "strong", 35, 5, "budget", 260, 130),
    item("Tawa Roti", "Simple whole wheat roti.", "Mild", true, "safe", "unsafe", "ok", 30, 12, "budget", 220, 90),
    item("Naan", "Soft restaurant-style bread.", "Mild", true, "safe", "unsafe", "weak", 25, 15, "standard", 360, 150),
    item("Khoba Roti", "Thick patterned Rajasthani roti.", "Mild", true, "safe", "unsafe", "strong", 45, 2, "standard", 380, 180)
  ],
  Desserts: [
    item("Ghevar", "Festive disc sweet with rabri.", "Mild", true, "safe", "unsafe", "strong", 20, 9, "premium", 640, 420),
    item("Malpua", "Fried pancakes soaked in syrup.", "Mild", true, "safe", "unsafe", "strong", 55, 7, "standard", 520, 290),
    item("Gulab Jamun", "Warm syrup-soaked milk dumplings.", "Mild", true, "safe", "unsafe", "ok", 30, 15, "budget", 360, 220),
    item("Kulfi", "Dense Indian ice cream.", "Mild", true, "safe", "safe", "ok", 10, 11, "standard", 420, 280),
    item("Moong Dal Halwa", "Rich lentil dessert with ghee.", "Mild", true, "safe", "safe", "strong", 75, 5, "premium", 700, 360)
  ],
  Extras: [
    item("Papad", "Roasted or fried crisp accompaniment.", "Mild", true, "safe", "unsafe", "strong", 10, 10, "budget", 140, 80),
    item("Lehsun Chutney", "Fiery garlic chutney.", "Hot", true, "unsafe", "safe", "strong", 20, 5, "budget", 160, 70),
    item("Mint Chutney", "Fresh coriander and mint chutney.", "Medium", true, "modifiable", "safe", "ok", 15, 9, "budget", 150, 90),
    item("Boondi Raita", "Curd and boondi side.", "Mild", true, "modifiable", "unsafe", "ok", 15, 8, "budget", 180, 110),
    item("Mango Pickle", "Sharp pickle for thali-style serving.", "Medium", true, "safe", "safe", "strong", 5, 12, "budget", 120, 70)
  ]
};

function item(
  name: string,
  description: string,
  spice: MenuItem["spice"],
  veg: boolean,
  jain: MenuItem["jain"],
  glutenFree: MenuItem["glutenFree"],
  culturalFit: MenuItem["culturalFit"],
  cookMinutes: number,
  orderAvailability: number,
  budgetTier: MenuItem["budgetTier"],
  swiggyEstimate: number,
  instamartEstimate: number
) {
  return { name, description, spice, veg, jain, glutenFree, culturalFit, cookMinutes, orderAvailability, budgetTier, swiggyEstimate, instamartEstimate };
}

export function generateMenu(profile: PartyProfile): MenuPlan {
  const multiplier = Math.max(0.65, profile.guestCount / 10);
  return categories.reduce((plan, category) => {
    plan[category] = marwariBase[category].map((base, index) => ({
      ...base,
      id: `${category}-${index}-${base.name.toLowerCase().replaceAll(" ", "-")}`,
      category,
      selected: index < (category === "Mains" ? 3 : 2),
      decision: category === "Drinks" || category === "Breads" || index % 2 === 0 ? "cook" : "order",
      swiggyEstimate: Math.round(base.swiggyEstimate * multiplier),
      instamartEstimate: Math.round(base.instamartEstimate * multiplier)
    }));
    return plan;
  }, {} as MenuPlan);
}

export function getSelectedItems(plan: MenuPlan): MenuItem[] {
  return categories.flatMap((category) => plan[category]).filter((item) => item.selected);
}

export function summarizeBudget(items: MenuItem[], profile: PartyProfile): BudgetSummary {
  const food = items.filter((item) => item.decision === "order").reduce((sum, item) => sum + item.swiggyEstimate, 0);
  const groceries = items.filter((item) => item.decision === "cook").reduce((sum, item) => sum + item.instamartEstimate, 0);
  const total = food + groceries;
  const ratio = total / profile.budget;
  return {
    food,
    groceries,
    total,
    perGuest: Math.round(total / Math.max(1, profile.guestCount)),
    status: ratio > 1 ? "over" : ratio > 0.85 ? "near" : "under"
  };
}

export function buildTimeline(items: MenuItem[], profile: PartyProfile): TimelineTask[] {
  const cookItems = items.filter((item) => item.decision === "cook");
  const longestCook = Math.max(60, ...cookItems.map((item) => item.cookMinutes));
  return [
    { time: "Night before", title: "Make-ahead prep", detail: "Soak dal, check serving ware, and marinate paneer if selected.", kind: "prep" },
    { time: "Morning", title: "Grocery buffer", detail: "Confirm Instamart cart and substitute unavailable items early.", kind: "order" },
    { time: `${longestCook + 90} min before`, title: "Start cooking base dishes", detail: "Begin the slowest main first, then prep chutneys and raita.", kind: "cook" },
    { time: "60 min before", title: "Place Swiggy food orders", detail: "Order restaurant items in batches because Food carts are single-restaurant.", kind: "order" },
    { time: "30 min before", title: "Hold and garnish", detail: "Set drinks cold or chai hot, garnish dishes, and lay out accompaniments.", kind: "serve" },
    { time: profile.partyTime || "Party time", title: "Serve", detail: "Bring starters out first and keep mains warm.", kind: "serve" }
  ];
}

export function getValidators(items: MenuItem[], profile: PartyProfile) {
  const starters = items.filter((item) => item.category === "Starters").length;
  const mains = items.filter((item) => item.category === "Mains").length;
  const weakCulture = items.filter((item) => item.culturalFit === "weak");
  const jainUnsafe = profile.jainGuests > 0 ? items.filter((item) => item.jain === "unsafe") : [];
  const glutenUnsafe = profile.glutenFreeGuests > 0 ? items.filter((item) => item.glutenFree === "unsafe") : [];

  return {
    serving: starters < 2 || mains < 2 ? "Light spread. Add 1-2 more starters or one dependable main." : "Serving spread looks balanced.",
    culture: weakCulture.length ? `${weakCulture.map((item) => item.name).join(", ")} may feel less ${profile.culture || "theme"}-specific.` : "Cultural fit is strong.",
    dietary: [
      jainUnsafe.length ? `${jainUnsafe.length} selected dishes are not Jain-safe.` : "Jain coverage is manageable.",
      glutenUnsafe.length ? `${glutenUnsafe.length} selected dishes contain gluten risk.` : "Gluten-free coverage is manageable."
    ]
  };
}

export function leftoverPrediction(items: MenuItem[], guestCount: number) {
  const mainCount = items.filter((item) => item.category === "Mains").length;
  if (mainCount >= 4 && guestCount <= 10) return "Likely 2-3 portions of dal or sabzi left. Refrigerate for 3 days or freeze for 2 weeks.";
  if (items.length < 10) return "Low leftover risk, but starters may run tight if guests arrive hungry.";
  return "Expect 1-2 portions of mains left if breads and desserts are served generously.";
}

export function weatherNudge(profile: PartyProfile) {
  if (profile.weather === "Hot") return "Hot day: push Aam Panna, Chaas, Nimbu Pani, and lighter starters.";
  if (profile.weather === "Rainy") return "Rainy day: keep chai or a hot starter ready instead of leaning only on cold drinks.";
  return "Pleasant weather: balanced hot starters and cool drinks should work well.";
}
