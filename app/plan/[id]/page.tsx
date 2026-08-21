"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, CalendarClock, ChefHat, CircleAlert,
  IndianRupee, Link2, LogOut, ShoppingBag, Sparkles
} from "lucide-react";
import { getRecipe } from "@/lib/recipes";
import {
  buildTimeline, generateMenu, getSelectedItems,
  getValidators, leftoverPrediction, summarizeBudget, weatherNudge
} from "@/lib/menu";
import { getPlan, savePlan } from "@/lib/store";
import { Category, EventPlan, MenuItem, MenuPlan, SelectedFoodItem } from "@/lib/types";
import { categories, categoryEmoji } from "@/lib/constants";
import { DishCard, AddCustomCard } from "@/app/components/DishCard";
import { OrderCard } from "@/app/components/OrderCard";
import { RecipeCard } from "@/app/components/RecipeCard";
import { BudgetBar, EmptyState, StatusLine, StatusPill } from "@/app/components/ui";

type Tab = "overview" | "menu" | "groceries" | "review";
const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "menu", label: "Menu Builder", icon: <Sparkles size={15} /> },
  { id: "groceries", label: "Cook Lane (Instamart)", icon: <ChefHat size={15} /> },
  { id: "review", label: "Order Lane (Swiggy)", icon: <ShoppingBag size={15} /> },
  { id: "overview", label: "Summary & Checkout", icon: <CircleAlert size={15} /> },
];

export default function PlanWorkspace() {
  const params = useParams();
  const router = useRouter();
  const [plan, setPlan] = useState<EventPlan | null>(null);
  const [tab, setTab] = useState<Tab>("menu");
  const [activeCategory, setActiveCategory] = useState<Category>("Drinks");
  const [isGenerating, setIsGenerating] = useState(false);
  const [swiggyAuth, setSwiggyAuth] = useState<{ connected: boolean; address?: { displayText: string } } | null>(null);

  const checkSwiggyStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/swiggy/status");
      if (res.ok) {
        const data = await res.json();
        setSwiggyAuth(data);
      }
    } catch {
      setSwiggyAuth({ connected: false });
    }
  }, []);

  useEffect(() => {
    const loaded = getPlan(params.id as string);
    if (!loaded) { router.push("/"); return; }
    if (!loaded.foodOrders) loaded.foodOrders = {};
    setPlan(loaded);

    // Read tab parameter from URL search query on mount
    const tabParam = new URLSearchParams(window.location.search).get("tab") as Tab;
    if (tabParam && ["overview", "menu", "groceries", "review"].includes(tabParam)) {
      setTab(tabParam);
    }

    checkSwiggyStatus();
  }, [params.id, router, checkSwiggyStatus]);

  const save = useCallback((updated: EventPlan) => {
    setPlan(updated);
    savePlan(updated);
  }, []);

  function patchItem(itemId: string, patch: Partial<MenuItem>) {
    if (!plan) return;
    const newMenu: MenuPlan = {} as MenuPlan;
    for (const cat of categories) {
      newMenu[cat] = plan.menu[cat].map((item) =>
        item.id === itemId ? { ...item, ...patch } : item
      );
    }
    save({ ...plan, menu: newMenu });
  }

  function addCustomItem(category: Category, item: MenuItem) {
    if (!plan) return;
    save({ ...plan, menu: { ...plan.menu, [category]: [...plan.menu[category], item] } });
  }

  function togglePantry(key: string) {
    if (!plan) return;
    save({ ...plan, pantry: { ...plan.pantry, [key]: !plan.pantry[key] } });
  }

  function pickFoodItem(picked: SelectedFoodItem) {
    if (!plan) return;
    if (!picked.swiggyItemId) {
      const next = { ...plan.foodOrders };
      delete next[picked.menuItemId];
      save({ ...plan, foodOrders: next });
    } else {
      save({ ...plan, foodOrders: { ...plan.foodOrders, [picked.menuItemId]: picked } });
    }
  }

  async function handleDisconnectSwiggy() {
    await fetch("/api/auth/swiggy/disconnect", { method: "POST" });
    setSwiggyAuth({ connected: false });
  }

  async function regenerate() {
    if (!plan) return;
    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan.profile),
      });
      if (res.ok) {
        const data = await res.json();
        save({ ...plan, menu: data.menu });
      }
    } catch {
      save({ ...plan, menu: generateMenu(plan.profile) });
    } finally {
      setIsGenerating(false);
    }
  }

  const selected = useMemo(() => plan ? getSelectedItems(plan.menu) : [], [plan]);
  const orderItems = useMemo(() => selected.filter((i) => i.decision === "order"), [selected]);
  const cookItems = useMemo(() => selected.filter((i) => i.decision === "cook"), [selected]);
  const budget = useMemo(() => plan ? summarizeBudget(selected, plan.profile) : null, [selected, plan]);
  const timeline = useMemo(() => plan ? buildTimeline(selected, plan.profile) : [], [selected, plan]);
  const validators = useMemo(() => plan ? getValidators(selected, plan.profile) : null, [selected, plan]);

  if (!plan || !budget || !validators) {
    return <div className="loadingScreen">Loading plan…</div>;
  }

  const connectHref = `/api/auth/swiggy/start?returnTo=/plan/${plan.id}`;

  return (
    <>
      {/* Sticky workspace header */}
      <header className="workspaceHeader">
        <button className="backBtn" onClick={() => router.push("/")} aria-label="Back to dashboard">
          <ArrowLeft size={18} /> Back
        </button>
        <div className="workspaceTitle">
          <span>{plan.emoji}</span>
          <div>
            <h1 className="workspaceName">{plan.name}</h1>
            <p className="workspaceMeta">
              {plan.profile.partyDate && `${plan.profile.partyDate} · `}
              {plan.profile.partyTime} · {plan.profile.guestCount} guests
            </p>
          </div>
        </div>
        <div className="workspaceHeaderRight" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {swiggyAuth?.connected ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="cartTag green" title={`Delivery address: ${swiggyAuth.address?.displayText || "Saved location"}`}>
                🟢 Swiggy Connected
              </span>
              <button className="smallButton" onClick={handleDisconnectSwiggy} title="Disconnect session" style={{ padding: "4px 8px" }}>
                <LogOut size={12} />
              </button>
            </div>
          ) : (
            <a className="smallButton" href={connectHref} style={{ background: "var(--swiggy)", color: "#fff", borderColor: "var(--swiggy)" }}>
              <Link2 size={14} /> Connect Swiggy
            </a>
          )}
          <StatusPill status={plan.status} />
        </div>
      </header>

      {/* Tab bar */}
      <nav className="tabBar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tabBtn ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>

      <main className="workspaceMain">
        {/* Swiggy connection nudge when user is on groceries or review tabs and disconnected */}
        {!swiggyAuth?.connected && (tab === "groceries" || tab === "review") && (
          <div className="voiceIntakeCard" style={{ marginBottom: 16, borderColor: "var(--swiggy)" }}>
            <div className="voiceIntakeHeader">
              <div>
                <span className="voiceIntakeKicker">Swiggy Access Live</span>
                <h3>Connect Swiggy to view live restaurants & groceries</h3>
              </div>
              <a className="primaryAction" href={connectHref} style={{ textDecoration: "none", fontSize: "0.85rem", padding: "8px 16px" }}>
                <Link2 size={14} /> Connect Swiggy Account
              </a>
            </div>
            <p className="voiceIntakeCopy" style={{ marginTop: 6 }}>
              Your redirect URI is whitelisted. Connecting logs in via Swiggy OAuth to load real restaurants in your area, real item pricing, and live Instamart inventory.
            </p>
          </div>
        )}

        {/* ── Overview ──────────────────────────────────────────── */}
        {tab === "overview" && (
          <div className="tabContent overviewTab">
            <div className="statChips">
              <div className="statChip">{plan.profile.guestCount} guests</div>
              <div className="statChip">₹{plan.profile.budget.toLocaleString("en-IN")} budget</div>
              <div className="statChip">{plan.profile.mealType}</div>
              <div className="statChip">{plan.profile.cuisine || "Mixed cuisine"}</div>
            </div>

            <div className="overviewCard">
              <div className="overviewCard-header">
                <IndianRupee size={16} /> Budget
                <span className={`budgetStatusBadge ${budget.status}`}>
                  {budget.status === "under" ? "On track" : budget.status === "near" ? "Near limit" : "Over budget"}
                </span>
              </div>
              <div className="budgetNumbers">
                <span>₹{budget.total.toLocaleString("en-IN")} <small>total</small></span>
                <span>₹{budget.food.toLocaleString("en-IN")} <small>food</small></span>
                <span>₹{budget.groceries.toLocaleString("en-IN")} <small>groceries</small></span>
              </div>
              <BudgetBar total={budget.total} budget={plan.profile.budget} />
              <p className="budgetCaption">₹{budget.perGuest}/guest · ₹{Math.ceil(budget.total / Math.max(1, plan.profile.coHosts))}/co-host</p>
            </div>

            {/* Weather nudge */}
            <div className="nudgeCard">
              <span>{plan.profile.weather === "Hot" ? "☀️" : plan.profile.weather === "Rainy" ? "🌧️" : "🌤️"}</span>
              <p>{weatherNudge(plan.profile)}</p>
            </div>

            {/* Smart checks */}
            <div className="overviewCard">
              <div className="overviewCard-header"><CircleAlert size={16} /> Smart Checks</div>
              <StatusLine label="Serving" value={validators.serving} />
              <StatusLine label="Culture" value={validators.culture} />
              {validators.dietary.map((line) => (
                <StatusLine key={line} label="Dietary" value={line} />
              ))}
              <StatusLine label="Leftovers" value={leftoverPrediction(selected, plan.profile.guestCount)} />
            </div>

            {/* Timeline */}
            <div className="overviewCard">
              <div className="overviewCard-header"><CalendarClock size={16} /> Party Timeline</div>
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
          </div>
        )}

        {/* ── Menu Builder ──────────────────────────────────────── */}
        {tab === "menu" && (
          <div className="tabContent menuTab">
            <div className="menuTabHeader">
              <div className="categoryFilterRow">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={`categoryFilterBtn ${activeCategory === cat ? "active" : ""}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {categoryEmoji[cat]} {cat}
                  </button>
                ))}
              </div>
              <button className="regenBtn" onClick={regenerate} disabled={isGenerating}>
                <Sparkles size={15} /> {isGenerating ? "Generating…" : "Regenerate"}
              </button>
            </div>

            <div className="dishGridV2">
              {plan.menu[activeCategory].map((item) => (
                <DishCard
                  key={item.id}
                  item={item}
                  onToggleSelect={() => patchItem(item.id, { selected: !item.selected })}
                  onToggleDecision={(d) => patchItem(item.id, { decision: d })}
                />
              ))}
              <AddCustomCard
                category={activeCategory}
                profile={plan.profile}
                onAdd={(item) => addCustomItem(activeCategory, item)}
              />
            </div>
          </div>
        )}

        {/* ── Groceries / Cook Lane ─────────────────────────────── */}
        {tab === "groceries" && (
          <div className="tabContent groceriesTab">
            <p className="tabIntro">
              <ChefHat size={15} /> Items you are cooking at home. Check off what you already have.
            </p>
            {cookItems.length === 0 ? (
              <EmptyState text='No cook items yet — go to Menu and toggle dishes to "Cook".' />
            ) : (
              <div className="laneStack">
                {cookItems.map((item) => (
                  <RecipeCard
                    key={item.id}
                    item={item}
                    guestCount={plan.profile.guestCount}
                    pantry={plan.pantry}
                    onToggle={togglePantry}
                  />
                ))}
              </div>
            )}

            {/* Instamart cart preview */}
            {cookItems.length > 0 && (
              <div className="instamartBox">
                <h3>🛒 Instamart buy list</h3>
                {cookItems
                  .flatMap((item) => {
                    const { ingredients } = getRecipe(item, plan.profile.guestCount);
                    return ingredients.filter((ing) => !plan.pantry[ing.key]);
                  })
                  .slice(0, 12)
                  .map((ing) => (
                    <div className="cartLine" key={ing.key}>
                      <span>{ing.name}</span>
                      <strong>{ing.qty}</strong>
                    </div>
                  ))}
                <p className="mcpNote">🔌 Real MCP: search_products + update_cart + checkout</p>
              </div>
            )}
          </div>
        )}

        {/* ── Review / Order Lane ───────────────────────────────── */}
        {tab === "review" && (
          <div className="tabContent reviewTab">
            <p className="tabIntro">
              <ShoppingBag size={15} /> Items you are ordering from Swiggy. Pick a restaurant per dish.
            </p>
            {orderItems.length === 0 ? (
              <EmptyState text='No order items yet — go to Menu and toggle dishes to "Order".' />
            ) : (
              <div className="laneStack">
                {orderItems.map((item) => (
                  <OrderCard
                    key={item.id}
                    item={item}
                    guestCount={plan.profile.guestCount}
                    vegOnly={plan.profile.dietMode === "Veg"}
                    picked={plan.foodOrders?.[item.id]}
                    onPick={pickFoodItem}
                  />
                ))}
              </div>
            )}
            {Object.keys(plan.foodOrders ?? {}).length > 0 && (
              <div className="instamartBox" style={{ marginTop: 16 }}>
                <h3>🛒 Swiggy Food — order summary</h3>
                {Object.values(plan.foodOrders).map((fo) => (
                  <div className="cartLine" key={fo.menuItemId}>
                    <span>{fo.menuItemName} × {fo.qty} — {fo.restaurantName}</span>
                    <strong>₹{fo.price * fo.qty}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Sticky footer */}
      <footer className="workspaceFooter">
        <div className="footerLeft">
          <span className="footerTotal">₹{budget.total.toLocaleString("en-IN")}</span>
          <span className="footerMeta">{plan.profile.guestCount} guests · {orderItems.length} to order · {cookItems.length} to cook</span>
        </div>
        <button
          className="primaryAction footerCta"
          onClick={() => router.push(`/plan/${plan.id}/checkout`)}
          disabled={selected.length === 0}
        >
          Review & Checkout →
        </button>
      </footer>
    </>
  );
}
