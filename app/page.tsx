"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  ChefHat,
  CircleAlert,
  ClipboardCheck,
  Gift,
  IndianRupee,
  Info,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Users
} from "lucide-react";
import {
  buildTimeline,
  generateMenu,
  getSelectedItems,
  getValidators,
  leftoverPrediction,
  summarizeBudget,
  weatherNudge
} from "@/lib/menu";
import { Category, MenuItem, MenuPlan, PartyProfile } from "@/lib/types";

const categories: Category[] = ["Drinks", "Starters", "Mains", "Breads", "Desserts", "Extras"];

const initialProfile: PartyProfile = {
  guestCount: 10,
  cuisine: "Rajasthani",
  dietMode: "Veg",
  mealType: "Dinner",
  theme: "Summer party",
  culture: "Marwari",
  description: "My friends love spicy food but one person is Jain.",
  budget: 3500,
  jainGuests: 1,
  glutenFreeGuests: 0,
  coHosts: 4,
  partyTime: "7:00 PM",
  weather: "Hot"
};

const categoryEmoji: Record<Category, string> = {
  Drinks: "🥤",
  Starters: "🍢",
  Mains: "🥘",
  Breads: "🫓",
  Desserts: "🍨",
  Extras: "🥗"
};

const dishEmoji: Record<string, string> = {
  "Aam Panna": "🥭",
  Chaas: "🥛",
  "Nimbu Pani": "🍋",
  Thandai: "🌰",
  "Masala Chai": "☕",
  "Mirchi Vada": "🌶️",
  Dhokla: "🟨",
  "Paneer Tikka": "🔥",
  "Aloo Tikki": "🥔",
  Samosa: "🥟",
  "Dal Baati Churma": "🥘",
  "Gatte ki Sabzi": "🍛",
  "Ker Sangri": "🌵",
  "Paneer Lababdar": "🧀",
  "Lehsuni Dal": "🧄",
  "Bajra Roti": "🫓",
  "Missi Roti": "🫓",
  "Tawa Roti": "🫓",
  Naan: "🫓",
  "Khoba Roti": "🫓",
  Ghevar: "🍯",
  Malpua: "🥞",
  "Gulab Jamun": "🍮",
  Kulfi: "🍦",
  "Moong Dal Halwa": "🍲",
  Papad: "⭕",
  "Lehsun Chutney": "🌶️",
  "Mint Chutney": "🌿",
  "Boondi Raita": "🥣",
  "Mango Pickle": "🥭"
};

export default function Home() {
  const [profile, setProfile] = useState<PartyProfile>(initialProfile);
  const [menu, setMenu] = useState<MenuPlan>(() => generateMenu(initialProfile));
  const [generationSource, setGenerationSource] = useState<"mock" | "gemini">("mock");
  const [isGenerating, setIsGenerating] = useState(false);
  const [pantry, setPantry] = useState<Record<string, boolean>>({
    "Dal Baati Churma-atta": true,
    "Dal Baati Churma-ghee": false,
    "Ker Sangri-dry masala": true,
    "Aam Panna-raw mango": false
  });

  const selected = useMemo(() => getSelectedItems(menu), [menu]);
  const orderItems = selected.filter((item) => item.decision === "order");
  const cookItems = selected.filter((item) => item.decision === "cook");
  const budget = useMemo(() => summarizeBudget(selected, profile), [selected, profile]);
  const timeline = useMemo(() => buildTimeline(selected, profile), [selected, profile]);
  const validators = useMemo(() => getValidators(selected, profile), [selected, profile]);
  const ingredients = useMemo(() => cookItems.flatMap((item) => getRecipe(item, profile.guestCount).ingredients), [cookItems, profile.guestCount]);
  const toBuy = ingredients.filter((ingredient) => !pantry[ingredient.key]);
  const inviteText = useMemo(() => buildInvite(profile, selected), [profile, selected]);
  const prepChecklist = useMemo(() => buildPrepChecklist(selected, profile), [selected, profile]);
  const substitutions = useMemo(() => buildSubstitutions(toBuy), [toBuy]);

  function updateProfile<K extends keyof PartyProfile>(key: K, value: PartyProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  async function regenerate() {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
      const data = (await response.json()) as { menu: MenuPlan; source: "mock" | "gemini" };
      setMenu(data.menu);
      setGenerationSource(data.source);
    } catch {
      setMenu(generateMenu(profile));
      setGenerationSource("mock");
    } finally {
      setIsGenerating(false);
    }
  }

  function patchItem(itemId: string, patch: Partial<MenuItem>) {
    setMenu((current) => {
      const next = { ...current };
      for (const category of categories) {
        next[category] = current[category].map((item) => (item.id === itemId ? { ...item, ...patch } : item));
      }
      return next;
    });
  }

  function addCustom(category: Category) {
    const customName = window.prompt(`Search and add a ${category.toLowerCase()} item`);
    if (!customName?.trim()) return;
    const custom: MenuItem = {
      id: `${category}-custom-${Date.now()}`,
      category,
      name: customName.trim(),
      description: "Custom Swiggy catalog search item.",
      spice: "Medium",
      veg: profile.dietMode !== "Non-veg",
      jain: "modifiable",
      glutenFree: "modifiable",
      culturalFit: "ok",
      cookMinutes: 35,
      orderAvailability: 6,
      budgetTier: "standard",
      decision: "order",
      selected: true,
      swiggyEstimate: Math.round(profile.guestCount * 55),
      instamartEstimate: Math.round(profile.guestCount * 35)
    };
    setMenu((current) => ({ ...current, [category]: [...current[category], custom] }));
  }

  return (
    <main className="appShell">
      <section className="heroBand">
        <div className="brandLockup">
          <div className="brandMark">🍽️</div>
          <div>
            <p className="brandName">HostPilot</p>
            <span>Hosting planner for Swiggy MCP</span>
          </div>
        </div>
        <div className="heroCopy">
          <span className="eyebrow">Plan menu → split cook/order → checkout prep</span>
          <h1>{profile.culture} {profile.mealType} for {profile.guestCount}</h1>
          <p>{weatherNudge(profile)} Built with Swiggy Food and Instamart lanes ready for MCP wiring.</p>
        </div>
        <div className={`budgetPill ${budget.status}`}>
          <IndianRupee size={18} />
          <strong>{budget.total.toLocaleString("en-IN")}</strong>
          <span>Rs {budget.food} food + Rs {budget.groceries} groceries</span>
        </div>
        <a className="guideButton" href="#guide" aria-label="Open HostPilot guide">
          <Info size={18} />
          Guide
        </a>
      </section>

      <div className="guideOverlay" id="guide" role="dialog" aria-modal="true" aria-label="HostPilot reading guide">
        <div className="guidePanel">
          <div className="guideHeader">
            <div>
              <span className="eyebrow dark">Reading guide</span>
              <h2>How to read HostPilot</h2>
            </div>
            <a className="selectButton static closeGuide" href="#" aria-label="Close guide">×</a>
          </div>
          <div className="guideSteps">
            <GuideStep number="1" title="Profile" text="Set guests, budget, dietary needs, cuisine, theme, and timing." />
            <GuideStep number="2" title="Menu" text="Pick dish cards by category. Each card can be selected, ordered, or cooked." />
            <GuideStep number="3A" title="Order Lane" text="Items marked Order show restaurant matches, ratings, ETAs, and portion guidance." />
            <GuideStep number="3B" title="Cook Lane" text="Items marked Cook show recipes, ingredients, pantry checkboxes, and Instamart cart preview." />
            <GuideStep number="4" title="Party Ops" text="Use checks, timeline, invite, prep checklist, substitutions, bill split, and feedback prompts." />
          </div>
        </div>
      </div>

      <section className="stepper">
        <a className="stepPill active" href="#party-basics"><span>1</span><strong>Profile</strong><small>Guests, budget, dietary</small></a>
        <a className="stepPill active" href="#menu-builder"><span>2</span><strong>Menu</strong><small>Pick dishes by category</small></a>
        <a className="stepPill active" href="#split-lanes"><span>3</span><strong>Split</strong><small>Order vs cook lanes</small></a>
        <a className="stepPill" href="#party-ops"><span>4</span><strong>Party Ops</strong><small>Invite, checklist, review</small></a>
      </section>

      <section className="contentGrid">
        <aside className="profilePanel panel" id="party-basics">
          <PanelTitle icon={<Users size={18} />} title="Party Basics" />
          <div className="fieldGrid">
            <NumberField label="Guests" value={profile.guestCount} onChange={(value) => updateProfile("guestCount", value)} />
            <NumberField label="Budget" value={profile.budget} onChange={(value) => updateProfile("budget", value)} />
            <NumberField label="Jain" value={profile.jainGuests} onChange={(value) => updateProfile("jainGuests", value)} />
            <NumberField label="Co-hosts" value={profile.coHosts} onChange={(value) => updateProfile("coHosts", value)} />
          </div>
          <div className="fieldGrid">
            <TextField label="Cuisine" value={profile.cuisine} onChange={(value) => updateProfile("cuisine", value)} />
            <TextField label="Culture" value={profile.culture} onChange={(value) => updateProfile("culture", value)} />
          </div>
          <Segmented
            options={["Lunch", "Dinner", "Brunch", "High Tea"] as const}
            value={profile.mealType}
            onChange={(value) => updateProfile("mealType", value)}
          />
          <Segmented
            options={["Veg", "Mixed", "Non-veg"] as const}
            value={profile.dietMode}
            onChange={(value) => updateProfile("dietMode", value)}
          />
          <TextField label="Theme" value={profile.theme} onChange={(value) => updateProfile("theme", value)} />
          <TextField label="Party time" value={profile.partyTime} onChange={(value) => updateProfile("partyTime", value)} />
          <label className="field">
            <span>Notes</span>
            <textarea value={profile.description} onChange={(event) => updateProfile("description", event.target.value)} />
          </label>
          <button className="primaryAction" onClick={regenerate}>
            <Sparkles size={18} /> {isGenerating ? "Generating..." : `Generate with ${generationSource === "gemini" ? "Gemini" : "AI"}`}
          </button>
        </aside>

        <section className="menuPanel panel" id="menu-builder">
          <div className="sectionHeader">
            <PanelTitle icon={<Sparkles size={18} />} title="Pick The Menu" />
            <span className="sourceBadge">{generationSource}</span>
          </div>
          <div className="categoryTabs">
            {categories.map((category) => (
              <a key={category} href={`#${category}`}>{categoryEmoji[category]} {category}</a>
            ))}
          </div>
          <div className="menuRows">
            {categories.map((category) => (
              <div className="categoryRow" id={category} key={category}>
                <div className="categoryTitle">
                  <h2>{categoryEmoji[category]} {category}</h2>
                  <button className="smallButton" onClick={() => addCustom(category)}>
                    <Search size={15} /> Add custom
                  </button>
                </div>
                <div className="dishRail">
                  {menu[category].map((item) => (
                    <article className={`dishCard ${item.selected ? "selected" : ""}`} key={item.id}>
                      <button className="selectButton" onClick={() => patchItem(item.id, { selected: !item.selected })} aria-label={`Select ${item.name}`}>
                        {item.selected ? <Check size={15} /> : <Plus size={15} />}
                      </button>
                      <div className="dishEmoji">{dishEmoji[item.name] ?? "🍽️"}</div>
                      <h3>{item.name}</h3>
                      <p>{item.description}</p>
                      <div className="tags">
                        <Tag value={item.spice === "Hot" ? "🔥 Spicy" : item.spice} />
                        <Tag value={item.jain === "safe" ? "🟢 Jain" : item.jain === "modifiable" ? "🟡 Modify" : "🔴 Onion/garlic"} tone={item.jain === "unsafe" ? "warn" : "ok"} />
                        <Tag value={item.budgetTier} />
                      </div>
                      <div className="decisionRow">
                        <button className={item.decision === "order" ? "active" : ""} onClick={() => patchItem(item.id, { decision: "order" })}>
                          <ShoppingBag size={15} /> Order
                        </button>
                        <button className={item.decision === "cook" ? "active" : ""} onClick={() => patchItem(item.id, { decision: "cook" })}>
                          <ChefHat size={15} /> Cook
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>

      <section className="lanesGrid" id="split-lanes">
        <section className="panel lane orderLane">
          <div className="laneHeader">
            <span className="stepLabel">Step 3A</span>
            <PanelTitle icon={<ShoppingBag size={18} />} title="Order Lane" />
          </div>
          <p className="laneIntro">Top-rated restaurant matches. MCP will later replace these mocks with `search_restaurants`, `search_menu`, and `update_food_cart`.</p>
          <div className="laneStack">
            {orderItems.length ? orderItems.map((item) => (
              <OrderCard key={`order-${item.id}`} item={item} guests={profile.guestCount} />
            )) : <EmptyState text="Mark dishes as Order to see restaurant options." />}
          </div>
        </section>

        <section className="panel lane cookLane">
          <div className="laneHeader">
            <span className="stepLabel green">Step 3B</span>
            <PanelTitle icon={<ChefHat size={18} />} title="Cook Lane" />
          </div>
          <p className="laneIntro">Recipe cards, pantry checks, and Instamart buy-list. Tick what you already have.</p>
          <div className="laneStack">
            {cookItems.length ? cookItems.map((item) => (
              <RecipeCard
                key={`cook-${item.id}`}
                item={item}
                guests={profile.guestCount}
                pantry={pantry}
                onToggle={(key) => setPantry((current) => ({ ...current, [key]: !current[key] }))}
              />
            )) : <EmptyState text="Mark dishes as Cook to see recipes and ingredients." />}
          </div>
          <div className="instamartBox">
            <h3>🛒 Instamart cart preview</h3>
            {toBuy.length ? toBuy.slice(0, 10).map((ingredient) => (
              <div className="cartLine" key={ingredient.key}>
                <span>{ingredient.name}</span>
                <strong>{ingredient.qty}</strong>
              </div>
            )) : <p>Everything is checked as already available.</p>}
          </div>
        </section>
      </section>

      <section className="opsGrid">
        <div className="panel">
          <PanelTitle icon={<CircleAlert size={18} />} title="Smart Checks" />
          <StatusLine label="Serving" value={validators.serving} />
          <StatusLine label="Culture" value={validators.culture} />
          {validators.dietary.map((line) => <StatusLine key={line} label="Dietary" value={line} />)}
          <StatusLine label="Leftovers" value={leftoverPrediction(selected, profile.guestCount)} />
        </div>

        <div className="panel">
          <PanelTitle icon={<CalendarClock size={18} />} title="Timeline" />
          <div className="timeline">
            {timeline.map((task) => (
              <div className={`timelineItem ${task.kind}`} key={`${task.time}-${task.title}`}>
                <span>{task.time}</span>
                <div>
                  <strong>{task.title}</strong>
                  <p>{task.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <PanelTitle icon={<IndianRupee size={18} />} title="Final Review" />
          <div className="reviewTotals">
            <strong>Rs {budget.total.toLocaleString("en-IN")}</strong>
            <span>Rs {Math.ceil(budget.total / Math.max(1, profile.coHosts))} per co-host</span>
          </div>
          <div className="reviewList">
            <div><span>Swiggy orders</span><strong>{orderItems.length}</strong></div>
            <div><span>Cook at home</span><strong>{cookItems.length}</strong></div>
            <div><span>Instamart items</span><strong>{toBuy.length}</strong></div>
          </div>
          <button className="primaryAction disabled" disabled>Checkout disabled in mock mode</button>
        </div>
      </section>

      <section className="partyToolsGrid" id="party-ops">
        <div className="panel">
          <PanelTitle icon={<MessageCircle size={18} />} title="Invite Generator" />
          <div className="inviteBox">{inviteText}</div>
          <button className="smallButton wide" onClick={() => navigator.clipboard.writeText(inviteText)}>
            Copy invite
          </button>
        </div>

        <div className="panel">
          <PanelTitle icon={<Gift size={18} />} title="Party Memory" />
          <div className="memoryCard">
            <strong>Repeatable insight</strong>
            <p>You usually order starters and cook mains at home. This plan follows that pattern for {orderItems.length} order items and {cookItems.length} cook items.</p>
          </div>
          <div className="memoryCard">
            <strong>Previous-party prompt</strong>
            <p>For a future logged-in version: "You hosted 8 people for Holi. Repeat that menu?"</p>
          </div>
        </div>

        <div className="panel">
          <PanelTitle icon={<ClipboardCheck size={18} />} title="Prep Checklist" />
          <div className="checklist">
            {prepChecklist.map((task) => (
              <label key={task}>
                <input type="checkbox" />
                <span>{task}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="panel">
          <PanelTitle icon={<Sparkles size={18} />} title="Smart Extras" />
          <StatusLine label="Plating" value={buildPlatingGuide(profile, selected)} />
          <StatusLine label="Substitute" value={substitutions} />
          <StatusLine label="Feedback" value="After the party: mark hits, leftovers, and missing quantities to improve the next plan." />
        </div>
      </section>
    </main>
  );
}

function OrderCard({ item, guests }: { item: MenuItem; guests: number }) {
  const restaurants = getRestaurants(item);
  return (
    <article className="flowCard">
      <div className="flowHeader">
        <div>
          <span className="flowEmoji">{dishEmoji[item.name] ?? "🍽️"}</span>
          <h3>{item.name}</h3>
        </div>
        <strong>Order {Math.max(1, Math.ceil(guests * 0.55))}-{Math.max(2, Math.ceil(guests * 0.75))} portions</strong>
      </div>
      <div className="restaurantList">
        {restaurants.map((restaurant) => (
          <div className="restaurantCard" key={restaurant.name}>
            <div>
              <strong>{restaurant.name}</strong>
              <span><Star size={13} fill="currentColor" /> {restaurant.rating} · {restaurant.eta} min · Rs {restaurant.price}</span>
            </div>
            <button className="smallButton">Add</button>
          </div>
        ))}
      </div>
    </article>
  );
}

function RecipeCard({ item, guests, pantry, onToggle }: { item: MenuItem; guests: number; pantry: Record<string, boolean>; onToggle: (key: string) => void }) {
  const recipe = getRecipe(item, guests);
  return (
    <article className="flowCard">
      <div className="flowHeader">
        <div>
          <span className="flowEmoji">{dishEmoji[item.name] ?? "🍽️"}</span>
          <h3>{item.name}</h3>
        </div>
        <strong>{item.cookMinutes} min</strong>
      </div>
      <ol className="recipeSteps">
        {recipe.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <div className="ingredientList">
        {recipe.ingredients.map((ingredient) => (
          <label className={`ingredient ${pantry[ingredient.key] ? "checked" : ""}`} key={ingredient.key}>
            <input type="checkbox" checked={Boolean(pantry[ingredient.key])} onChange={() => onToggle(ingredient.key)} />
            <span>{ingredient.name}</span>
            <strong>{ingredient.qty}</strong>
          </label>
        ))}
      </div>
    </article>
  );
}

function getRestaurants(item: MenuItem) {
  const base = [
    { name: "Marwar Bhoj", rating: "4.5", eta: 32, price: item.swiggyEstimate },
    { name: "Rajasthani Rasoi", rating: "4.4", eta: 28, price: Math.max(120, item.swiggyEstimate - 70) },
    { name: "Thali Junction", rating: "4.2", eta: 38, price: Math.max(110, item.swiggyEstimate - 120) }
  ];
  if (item.culturalFit === "weak") {
    return [
      { name: "Tandoor Express", rating: "4.6", eta: 25, price: item.swiggyEstimate },
      { name: "Punjabi Angithi", rating: "4.4", eta: 31, price: Math.max(140, item.swiggyEstimate - 80) },
      { name: "North Feast", rating: "4.1", eta: 35, price: Math.max(120, item.swiggyEstimate - 130) }
    ];
  }
  return base;
}

function getRecipe(item: MenuItem, guests: number) {
  const scale = Math.max(1, Math.round(guests / 5));
  const key = normalizeDishName(item.name);
  const recipe = (ingredients: Array<{ name: string; qty: string; key: string }>, steps: string[]) => ({ ingredients, steps });
  const withKey = (name: string, qty: string) => ({ name, qty, key: `${item.name}-${name.toLowerCase()}` });

  if (key.includes("chaas") || key.includes("chach") || key.includes("buttermilk")) {
    return recipe(
      [
        withKey("Curd", `${scale} kg`),
        withKey("Chilled water", `${scale * 1.5} L`),
        withKey("Roasted cumin powder", `${scale} small pack`),
        withKey("Black salt", `${scale} small pack`),
        withKey("Mint or coriander", `${scale} bunch`)
      ],
      [
        "Whisk curd until smooth, then dilute with chilled water.",
        "Season with roasted cumin, black salt, and a little regular salt.",
        "Chill until service and garnish with mint or coriander."
      ]
    );
  }

  if (key.includes("jaljeera")) {
    return recipe(
      [
        withKey("Jaljeera powder", `${scale} pack`),
        withKey("Mint", `${scale} bunch`),
        withKey("Lemons", `${scale * 6} pcs`),
        withKey("Soda or chilled water", `${scale * 2} L`)
      ],
      [
        "Mix jaljeera powder with chilled water and lemon juice.",
        "Crush mint lightly and stir it in.",
        "Keep cold; add soda just before guests arrive."
      ]
    );
  }

  if (key.includes("aam") || key.includes("panna")) {
    return recipe(
      [
        withKey("Raw mango", `${scale * 3} pcs`),
        withKey("Sugar or jaggery", `${scale * 250} g`),
        withKey("Roasted cumin powder", `${scale} small pack`),
        withKey("Mint", `${scale} bunch`)
      ],
      [
        "Boil or pressure-cook raw mangoes until soft.",
        "Blend pulp with sugar, roasted cumin, black salt, and water.",
        "Chill the concentrate and dilute with cold water before serving."
      ]
    );
  }

  if (key.includes("dalbaati") || key.includes("dalbaatichurma")) {
    return recipe(
      [
      { name: "Wheat atta", qty: `${scale} kg`, key: `${item.name}-atta` },
      { name: "Toor/moong dal", qty: `${scale * 500} g`, key: `${item.name}-dal` },
      { name: "Ghee", qty: `${scale * 250} ml`, key: `${item.name}-ghee` },
      { name: "Jaggery/sugar", qty: `${scale * 250} g`, key: `${item.name}-sugar` }
      ],
      [
        "Soak and cook dal with turmeric and salt until soft.",
        "Knead stiff baati dough with atta, ghee, ajwain, and water.",
        "Bake or air-fry baati until crisp, then dip lightly in ghee.",
        "Crush some baati with ghee and jaggery for churma."
      ]
    );
  }

  if (key.includes("ker") || key.includes("sangri")) {
    return recipe(
      [
      { name: "Ker sangri mix", qty: `${scale * 250} g`, key: `${item.name}-main` },
      { name: "Mustard oil", qty: `${scale * 100} ml`, key: `${item.name}-ghee` },
      { name: "Rajasthani dry masala", qty: `${scale} pouch`, key: `${item.name}-dry masala` },
      { name: "Amchur", qty: `${scale} pack`, key: `${item.name}-amchur` }
      ],
      [
        "Soak ker sangri in warm water, then rinse well.",
        "Cook with mustard oil, dry spices, and amchur.",
        "Keep it semi-dry so it works as a thali side."
      ]
    );
  }

  if (key.includes("gatte")) {
    return recipe(
      [
        withKey("Besan", `${scale * 500} g`),
        withKey("Curd", `${scale * 500} g`),
        withKey("Ghee or oil", `${scale * 100} ml`),
        withKey("Rajasthani masala", `${scale} pouch`)
      ],
      [
        "Make a firm besan dough with spices and a little oil.",
        "Boil dough logs, slice into gatte, and reserve cooking water.",
        "Simmer gatte in a curd-based gravy until thick."
      ]
    );
  }

  if (key.includes("dhokla")) {
    return recipe(
      [
        withKey("Besan", `${scale * 500} g`),
        withKey("Curd", `${scale * 500} g`),
        withKey("Eno fruit salt", `${scale} small pack`),
        withKey("Mustard seeds", `${scale} small pack`),
        withKey("Green chillies", `${scale * 100} g`),
        withKey("Curry leaves", `${scale} bunch`)
      ],
      [
        "Whisk besan, curd, water, salt, turmeric, and ginger-green chilli paste into a smooth batter.",
        "Fold in Eno just before steaming so the dhokla stays soft.",
        "Steam until set, then temper mustard seeds, curry leaves, and chillies in a little oil.",
        "Cut into squares and garnish with coriander or grated coconut."
      ]
    );
  }

  if (key.includes("roti") || key.includes("baati") || key.includes("phulka") || key.includes("naan") || key.includes("puri")) {
    const isMissi = key.includes("missi");
    const isBajra = key.includes("bajra");
    return recipe(
      [
        withKey(isBajra ? "Bajra flour" : isMissi ? "Besan" : "Wheat atta", isMissi ? `${scale * 700} g` : `${scale} kg`),
        ...(isMissi ? [withKey("Wheat atta", `${scale * 300} g`)] : []),
        withKey("Ghee", `${scale * 150} ml`),
        withKey("Ajwain", `${scale} small pack`),
        withKey(isMissi ? "Kasuri methi" : "Curd", isMissi ? `${scale} small pack` : `${scale * 250} g`)
      ],
      [
        isMissi ? "Mix besan, wheat atta, ajwain, kasuri methi, chilli, turmeric, and salt." : "Knead dough with flour, salt, and enough water or curd.",
        "Rest the dough for 20 minutes.",
        "Roll and cook fresh close to service; brush with ghee."
      ]
    );
  }

  if (key.includes("pakode") || key.includes("vada") || key.includes("tikki") || key.includes("samosa") || key.includes("kachori")) {
    return recipe(
      [
        withKey(key.includes("paneer") ? "Paneer" : "Potato or dal filling", `${scale * 500} g`),
        withKey("Besan or maida", `${scale * 500} g`),
        withKey("Frying oil", `${scale} L`),
        withKey("Green chutney", `${scale} pack`)
      ],
      [
        "Prepare filling and adjust spice level for guests.",
        "Shape or batter the starter pieces.",
        "Fry in batches 30-45 minutes before serving so they stay crisp."
      ]
    );
  }

  if (key.includes("ghevar") || key.includes("malpua") || key.includes("laddoo") || key.includes("halwa") || key.includes("jamun")) {
    if (key.includes("ghevar")) {
      return recipe(
        [
          withKey("Maida", `${scale * 500} g`),
          withKey("Ghee", `${scale * 250} ml`),
          withKey("Sugar", `${scale * 500} g`),
          withKey("Rabri", `${scale * 500} g`),
          withKey("Pistachio or almond slivers", `${scale} pack`)
        ],
        [
          "Make a thin chilled batter with maida, ghee, and cold water.",
          "Pour batter carefully into hot ghee or oil to form lace-like discs.",
          "Dip briefly in sugar syrup and top with rabri and nuts."
        ]
      );
    }
    if (key.includes("malpua")) {
      return recipe(
        [
          withKey("Maida", `${scale * 500} g`),
          withKey("Semolina", `${scale * 250} g`),
          withKey("Milk", `${scale} L`),
          withKey("Sugar", `${scale * 500} g`),
          withKey("Fennel seeds", `${scale} small pack`)
        ],
        [
          "Make a pourable batter with maida, semolina, milk, fennel, and a little sugar.",
          "Rest the batter so the semolina softens.",
          "Shallow-fry small malpuas and dip them in warm sugar syrup."
        ]
      );
    }
    return recipe(
      [
        withKey("Maida or atta", `${scale * 500} g`),
        withKey("Ghee", `${scale * 250} ml`),
        withKey("Sugar", `${scale * 500} g`),
        withKey("Cardamom and nuts", `${scale} pack`)
      ],
      [
        "Prepare the batter or base mixture.",
        "Cook or fry until golden and aromatic.",
        "Finish with sugar syrup, ghee, cardamom, and nuts."
      ]
    );
  }

  if (key.includes("raita")) {
    return recipe(
      [
        withKey("Curd", `${scale} kg`),
        withKey("Boondi", `${scale * 250} g`),
        withKey("Roasted cumin powder", `${scale} small pack`),
        withKey("Coriander", `${scale} bunch`)
      ],
      [
        "Whisk curd with salt and roasted cumin.",
        "Add boondi shortly before serving so it keeps texture.",
        "Chill and garnish with coriander."
      ]
    );
  }

  if (key.includes("papad")) {
    return recipe(
      [
        withKey("Papad", `${guests * 2} pcs`),
        withKey("Chaat masala", `${scale} small pack`),
        withKey("Cucumber", `${scale * 2} pcs`),
        withKey("Tomato", `${scale * 4} pcs`),
        withKey("Coriander", `${scale} bunch`)
      ],
      [
        "Roast papads close to service so they stay crisp.",
        "For masala papad, top with finely chopped tomato, cucumber, coriander, and chaat masala.",
        "Keep toppings separate until serving to avoid soggy papad."
      ]
    );
  }

  if (key.includes("lehsun") || key.includes("garlic") || key.includes("chutney")) {
    return recipe(
      [
        withKey("Garlic cloves", `${scale * 250} g`),
        withKey("Dry red chillies", `${scale * 100} g`),
        withKey("Mustard oil", `${scale * 150} ml`),
        withKey("Lemon", `${scale * 4} pcs`),
        withKey("Cumin", `${scale} small pack`)
      ],
      [
        "Soak dry red chillies in warm water until soft.",
        "Blend chillies with garlic, cumin, salt, and lemon juice.",
        "Temper lightly with mustard oil and store chilled until serving."
      ]
    );
  }

  if (item.category === "Drinks") {
    return recipe(
      [withKey("Base drink ingredient", `${scale} pack`), withKey("Chilled water or milk", `${scale * 2} L`), withKey("Sugar or salt", `${scale} pack`), withKey("Mint or garnish", `${scale} bunch`)],
      ["Mix the drink base with chilled liquid.", "Balance sweetness, salt, or spice.", "Keep cold and garnish just before serving."]
    );
  }

  return recipe(
    [withKey("Main ingredient", `${scale * 500} g`), withKey("Cooking oil or ghee", `${scale * 100} ml`), withKey("Dish-specific spices", `${scale} pack`), withKey("Fresh garnish", `${scale} bunch`)],
    [`Prep the main ingredient for ${item.name}.`, "Cook with the right spice base for the dish.", "Finish close to service and hold at the right temperature."]
  );
}

function normalizeDishName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function buildInvite(profile: PartyProfile, items: MenuItem[]) {
  const menuNames = items.slice(0, 6).map((item) => item.name).join(", ");
  return `🎉 You're invited to a ${profile.culture} ${profile.mealType}!\n\n📅 ${profile.partyTime}\n🍽️ Menu: ${menuNames}\n🥤 Drinks and snacks planned for ${profile.guestCount} guests\n✨ Theme: ${profile.theme}`;
}

function buildPrepChecklist(items: MenuItem[], profile: PartyProfile) {
  const cookItems = items.filter((item) => item.decision === "cook");
  const orderItems = items.filter((item) => item.decision === "order");
  return [
    "Night before: soak dal and check serving bowls",
    "Morning: confirm Instamart substitutions",
    cookItems.length ? `3 PM: prep ingredients for ${cookItems.slice(0, 2).map((item) => item.name).join(", ")}` : "3 PM: prep serving table",
    "4 PM: start longest-cook dish",
    orderItems.length ? `6 PM: place Swiggy orders for ${orderItems.slice(0, 2).map((item) => item.name).join(", ")}` : "6 PM: keep food warm",
    `${profile.partyTime}: serve starters first`
  ];
}

function buildPlatingGuide(profile: PartyProfile, items: MenuItem[]) {
  const hasDalBaati = items.some((item) => item.name === "Dal Baati Churma");
  if (profile.culture.toLowerCase().includes("marwari") || hasDalBaati) {
    return "Serve dal baati in a thali-style layout, keep churma separate, and garnish drinks with mint.";
  }
  return "Use one large central platter for mains, small bowls for chutneys, and label Jain-safe dishes clearly.";
}

function buildSubstitutions(toBuy: Array<{ name: string; qty: string; key: string }>) {
  const names = toBuy.map((item) => item.name.toLowerCase());
  if (names.some((name) => name.includes("cumin") || name.includes("masala"))) {
    return "If jaljeera or cumin mix is out, try chaat masala for tang or roasted cumin powder for a milder swap.";
  }
  if (names.some((name) => name.includes("raw mango"))) {
    return "If raw mango is unavailable, use lemon juice plus a little amchur for a similar sour note.";
  }
  return "No risky grocery gaps yet. Instamart substitutions will appear here when products are unavailable.";
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="number" min={0} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Segmented<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="segmented">
      {options.map((option) => (
        <button key={option} className={value === option ? "active" : ""} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}

function PanelTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="panelTitle">
      {icon}
      <h2>{title}</h2>
    </div>
  );
}

function Tag({ value, tone = "neutral" }: { value: string; tone?: "neutral" | "ok" | "warn" }) {
  return <span className={`tag ${tone}`}>{value}</span>;
}

function StatusLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="statusLine">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="emptyState">{text}</div>;
}

function GuideStep({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <div className="guideStep">
      <span>{number}</span>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
