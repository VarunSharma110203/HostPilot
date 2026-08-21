"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle, Link2, Loader } from "lucide-react";
import { getPlan, savePlan } from "@/lib/store";
import { EventPlan, SelectedFoodItem } from "@/lib/types";
import { getSelectedItems, summarizeBudget } from "@/lib/menu";
import { getRecipe } from "@/lib/recipes";
import { BudgetBar } from "@/app/components/ui";

type TrackerStep = { label: string; done: boolean; active: boolean };

const FOOD_STEPS = ["Order placed", "Preparing", "Out for delivery", "Delivered"];
const IM_STEPS = ["Slot confirmed", "Being packed", "Out for delivery", "Delivered"];

/** Group food orders by restaurantId for multi-restaurant batching */
function groupByRestaurant(foodOrders: Record<string, SelectedFoodItem>) {
  const groups: Record<string, SelectedFoodItem[]> = {};
  for (const fo of Object.values(foodOrders)) {
    if (!groups[fo.restaurantId]) groups[fo.restaurantId] = [];
    groups[fo.restaurantId].push(fo);
  }
  return groups;
}

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const [plan, setPlan] = useState<EventPlan | null>(null);
  const [ordered, setOrdered] = useState(false);
  const [foodStep, setFoodStep] = useState(0);
  const [imStep, setImStep] = useState(0);
  const [confetti, setConfetti] = useState(false);
  const [authStatus, setAuthStatus] = useState<string | null>(null);

  // Per-restaurant-batch cart state: { restaurantId -> { status, liveTotal } }
  const [batchState, setBatchState] = useState<
    Record<string, { status: "idle" | "staging" | "staged" | "ordering" | "ordered" | "error"; liveTotal?: number; error?: string; orderId?: string }>
  >({});

  // Instamart cart
  const [imCartStatus, setImCartStatus] = useState<string | null>(null);
  const [imPlacing, setImPlacing] = useState(false);

  useEffect(() => {
    const loaded = getPlan(params.id as string);
    if (!loaded) { router.push("/"); return; }
    // Migrate old plans that don't have foodOrders
    if (!loaded.foodOrders) loaded.foodOrders = {};
    setPlan(loaded);
    const swiggy = new URLSearchParams(window.location.search).get("swiggy");
    if (swiggy) setAuthStatus(swiggy);
  }, [params.id, router]);

  const selected = useMemo(() => (plan ? getSelectedItems(plan.menu) : []), [plan]);
  const orderItems = useMemo(() => selected.filter((i) => i.decision === "order"), [selected]);
  const cookItems = useMemo(() => selected.filter((i) => i.decision === "cook"), [selected]);
  const budget = useMemo(() => (plan ? summarizeBudget(selected, plan.profile) : null), [selected, plan]);

  const toBuy = useMemo(() => {
    if (!plan) return [];
    return cookItems.flatMap((item) => {
      const recipe = getRecipe(item, plan.profile.guestCount);
      return recipe.ingredients.filter((ing) => !plan.pantry[ing.key]);
    });
  }, [cookItems, plan]);

  const restaurantGroups = useMemo(
    () => (plan ? groupByRestaurant(plan.foodOrders ?? {}) : {}),
    [plan]
  );

  /** Prepare (stage) a restaurant batch into the Swiggy Food cart */
  async function prepareCart(restaurantId: string) {
    const items = restaurantGroups[restaurantId];
    if (!items?.length) return;
    const restaurantName = items[0].restaurantName;

    setBatchState((prev) => ({ ...prev, [restaurantId]: { status: "staging" } }));
    try {
      const resp = await fetch("/api/swiggy/food-cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          restaurantName,
          cartItems: items.map((fo) => ({ itemId: fo.swiggyItemId, qty: fo.qty })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setBatchState((prev) => ({ ...prev, [restaurantId]: { status: "error", error: data?.error?.message ?? "Cart update failed" } }));
        return;
      }
      const liveTotal = data?.data?.cart?.totalAmount ?? data?.data?.cart?.bill?.totalAmount;
      setBatchState((prev) => ({ ...prev, [restaurantId]: { status: "staged", liveTotal } }));
    } catch {
      setBatchState((prev) => ({ ...prev, [restaurantId]: { status: "error", error: "Network error. Try again." } }));
    }
  }

  /** Place the food order for a staged restaurant batch */
  async function placeFoodOrderBatch(restaurantId: string) {
    setBatchState((prev) => ({ ...prev, [restaurantId]: { ...prev[restaurantId], status: "ordering" } }));
    try {
      const resp = await fetch("/api/swiggy/food-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: "Cash" }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setBatchState((prev) => ({ ...prev, [restaurantId]: { ...prev[restaurantId], status: "error", error: data?.error?.message ?? "Order failed" } }));
        return;
      }
      const orderId = data?.data?.orderId;
      setBatchState((prev) => ({ ...prev, [restaurantId]: { ...prev[restaurantId], status: "ordered", orderId } }));
    } catch {
      setBatchState((prev) => ({ ...prev, [restaurantId]: { ...prev[restaurantId], status: "error", error: "Network error. Try again." } }));
    }
  }

  async function placeInstamartOrder() {
    setImPlacing(true);
    setImCartStatus(null);
    try {
      const resp = await fetch("/api/swiggy/checkout", { method: "POST" });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setImCartStatus(data?.error?.message ?? "Checkout failed");
        return;
      }
      setImCartStatus(data?.message ?? "Instamart order placed successfully");
    } catch {
      setImCartStatus("Checkout failed");
    } finally {
      setImPlacing(false);
    }
  }

  function handlePlaceOrderMock() {
    if (!plan) return;
    setOrdered(true);
    setConfetti(true);
    savePlan({ ...plan, status: "ordered" });

    let fs = 0;
    let is = 0;
    const interval = setInterval(() => {
      fs = Math.min(fs + 1, FOOD_STEPS.length - 1);
      is = Math.min(is + 1, IM_STEPS.length - 1);
      setFoodStep(fs);
      setImStep(is);
      if (fs === FOOD_STEPS.length - 1 && is === IM_STEPS.length - 1) clearInterval(interval);
    }, 3000);
    setTimeout(() => setConfetti(false), 4000);
  }

  if (!plan || !budget) return <div className="loadingScreen">Loading...</div>;

  const perHost = Math.ceil(budget.total / Math.max(1, plan.profile.coHosts));

  function makeSteps(steps: string[], currentStep: number): TrackerStep[] {
    return steps.map((label, i) => ({
      label,
      done: i < currentStep,
      active: i === currentStep,
    }));
  }

  const connectHref = `/api/auth/swiggy/start?returnTo=/plan/${plan.id}/checkout`;
  const hasRestaurantPicks = Object.keys(restaurantGroups).length > 0;
  const allOrdered = hasRestaurantPicks && Object.keys(restaurantGroups).every((rid) => batchState[rid]?.status === "ordered");

  return (
    <>
      <header className="workspaceHeader">
        <button className="backBtn" onClick={() => router.push(`/plan/${plan.id}`)} aria-label="Back to plan">
          <ArrowLeft size={18} /> Back
        </button>
        <div className="workspaceTitle">
          <span>{plan.emoji}</span>
          <div>
            <h1 className="workspaceName">{plan.name}</h1>
            <p className="workspaceMeta">Checkout</p>
          </div>
        </div>
        <div className="workspaceHeaderRight">
          <a className="smallButton" href={connectHref}>
            <Link2 size={14} /> Connect Swiggy
          </a>
        </div>
      </header>

      <main className="workspaceMain checkoutMain">
        {authStatus && (
          <div className={authStatus === "error" ? "voiceIntakeError" : "voiceIntakeHint"}>
            <span>{authStatus === "connected" ? "✅ Swiggy connected successfully." : `Swiggy auth status: ${authStatus}`}</span>
          </div>
        )}

        {confetti && (
          <div className="confettiWrap" aria-hidden="true">
            {Array.from({ length: 30 }).map((_, i) => (
              <div
                key={i}
                className={`confetti-piece piece-${i % 6}`}
                style={{ left: `${(i / 30) * 100}%`, animationDelay: `${i * 0.07}s` }}
              />
            ))}
          </div>
        )}

        {!ordered ? (
          <div className="cartReview">
            <div className="cartColumns">

              {/* ── Swiggy Food Column ── */}
              <div className="cartColumn food">
                <div className="cartColumnHeader">
                  <h2>Swiggy Food</h2>
                  <span className="cartTag orange">Food orders</span>
                </div>

                {orderItems.length === 0 ? (
                  <p className="cartEmpty">No items to order from Swiggy.</p>
                ) : !hasRestaurantPicks ? (
                  <div className="voiceIntakeHint" style={{ margin: "8px 0" }}>
                    <span>Go to <strong>Order Lane</strong> and tap <strong>Add</strong> next to a restaurant for each dish first.</span>
                  </div>
                ) : (
                  Object.entries(restaurantGroups).map(([restaurantId, items]) => {
                    const batch = batchState[restaurantId] ?? { status: "idle" };
                    const batchTotal = items.reduce((s, fo) => s + fo.price * fo.qty, 0);
                    const liveTotal = batch.liveTotal ?? batchTotal;

                    return (
                      <div key={restaurantId} className="restaurantBatch">
                        <div className="restaurantBatchHeader">
                          <strong>{items[0].restaurantName}</strong>
                          <span className="cartTag orange">{items.length} dish{items.length > 1 ? "es" : ""}</span>
                        </div>

                        {items.map((fo) => (
                          <div className="cartItemRow" key={fo.menuItemId}>
                            <span>{fo.menuItemName} × {fo.qty}</span>
                            <span>₹{fo.price * fo.qty}</span>
                          </div>
                        ))}

                        {batch.status === "staged" || batch.status === "ordering" || batch.status === "ordered" ? (
                          <div className="cartSubtotal">
                            <span>Live cart total</span>
                            <strong>₹{liveTotal.toLocaleString("en-IN")}</strong>
                          </div>
                        ) : (
                          <div className="cartSubtotal">
                            <span>Estimated total</span>
                            <strong>₹{batchTotal.toLocaleString("en-IN")}</strong>
                          </div>
                        )}

                        {liveTotal >= 1000 && (
                          <p className="cartWarning">⚠️ Cart total ≥ ₹1,000 — Swiggy beta limit. Split across restaurants.</p>
                        )}

                        {batch.status === "error" && (
                          <p className="cartWarning">{batch.error}</p>
                        )}

                        <div className="batchActions">
                          {(batch.status === "idle" || batch.status === "error") && (
                            <button className="smallButton" onClick={() => prepareCart(restaurantId)} disabled={liveTotal >= 1000}>
                              Prepare cart
                            </button>
                          )}
                          {batch.status === "staging" && (
                            <button className="smallButton" disabled>
                              <Loader size={12} className="spin" /> Staging…
                            </button>
                          )}
                          {batch.status === "staged" && (
                            <button
                              className="primaryAction"
                              onClick={() => placeFoodOrderBatch(restaurantId)}
                              disabled={liveTotal >= 1000}
                            >
                              Place order — Cash on Delivery
                            </button>
                          )}
                          {batch.status === "ordering" && (
                            <button className="primaryAction" disabled>
                              <Loader size={12} className="spin" /> Placing…
                            </button>
                          )}
                          {batch.status === "ordered" && (
                            <div className="voiceIntakeHint">
                              <CheckCircle size={14} />
                              <span>Order placed{batch.orderId ? ` · ID ${batch.orderId}` : ""}!</span>
                            </div>
                          )}
                        </div>
                        <p className="mcpNote">🔌 Real MCP: update_food_cart → get_food_cart → place_food_order</p>
                      </div>
                    );
                  })
                )}
              </div>

              {/* ── Instamart Column ── */}
              <div className="cartColumn groceries">
                <div className="cartColumnHeader">
                  <h2>Instamart</h2>
                  <span className="cartTag green">Groceries</span>
                </div>
                {toBuy.length === 0 ? (
                  <p className="cartEmpty">All grocery items are already in your pantry.</p>
                ) : (
                  <>
                    {toBuy.map((ing) => (
                      <div className="cartItemRow" key={ing.key}>
                        <span>{ing.name}</span>
                        <span>{ing.qty}</span>
                      </div>
                    ))}
                    <div className="cartSubtotal">
                      <span>Est. grocery cost</span>
                      <strong>₹{budget.groceries.toLocaleString("en-IN")}</strong>
                    </div>
                    {imCartStatus && (
                      <div className={imCartStatus.toLowerCase().includes("fail") || imCartStatus.toLowerCase().includes("restrict") ? "voiceIntakeError" : "voiceIntakeHint"} style={{ marginTop: 8 }}>
                        <span>{imCartStatus}</span>
                      </div>
                    )}
                    <button className="primaryAction placeOrderBtn" onClick={placeInstamartOrder} disabled={imPlacing} style={{ marginTop: 10 }}>
                      {imPlacing ? <><Loader size={12} className="spin" /> Placing…</> : "Place Instamart order"}
                    </button>
                    <p className="mcpNote">🔌 Real MCP: update_cart → checkout</p>
                  </>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="checkoutSummary">
              <h3>Summary</h3>
              <BudgetBar total={budget.total} budget={plan.profile.budget} />
              <div className="summaryRows">
                <div><span>Swiggy Food</span><strong>₹{budget.food.toLocaleString("en-IN")}</strong></div>
                <div><span>Instamart Groceries</span><strong>₹{budget.groceries.toLocaleString("en-IN")}</strong></div>
                <div className="summaryTotal"><span>Total</span><strong>₹{budget.total.toLocaleString("en-IN")}</strong></div>
                <div><span>Per guest</span><strong>₹{budget.perGuest}</strong></div>
                <div><span>Per co-host</span><strong>₹{perHost}</strong></div>
              </div>
              {allOrdered && (
                <button className="primaryAction" style={{ marginTop: 16 }} onClick={handlePlaceOrderMock}>
                  All done — track orders →
                </button>
              )}
              <p className="checkoutDisclaimer">
                Food orders use Cash on Delivery via the Swiggy MCP beta. Instamart uses the authenticated cart + checkout flow.
              </p>
            </div>
          </div>
        ) : (
          <div className="trackerPhase">
            <div className="trackerHero">
              <CheckCircle size={48} color="var(--instamart)" />
              <h2>Order placed!</h2>
              <p>Tracking your Swiggy and Instamart orders in real time.</p>
            </div>

            <div className="trackerGrid">
              <div className="trackerLane food">
                <h3>Swiggy Food</h3>
                <div className="trackerSteps">
                  {makeSteps(FOOD_STEPS, foodStep).map((s, i) => (
                    <div key={s.label} className={`trackerStep ${s.done ? "done" : s.active ? "active" : ""}`}>
                      <div className="trackerDot" />
                      {i < FOOD_STEPS.length - 1 && <div className="trackerLine" />}
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="trackerLane groceries">
                <h3>Instamart</h3>
                <div className="trackerSteps">
                  {makeSteps(IM_STEPS, imStep).map((s, i) => (
                    <div key={s.label} className={`trackerStep ${s.done ? "done" : s.active ? "active" : ""}`}>
                      <div className="trackerDot" />
                      {i < IM_STEPS.length - 1 && <div className="trackerLine" />}
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="overviewCard trackerChecklist">
              <div className="overviewCard-header">Party Prep Checklist</div>
              {[
                "Set up the table and serving ware",
                "Keep cooked dishes warm",
                "Chill drinks and desserts",
                "Keep labels for Jain-safe dishes",
                "Set out chutneys and condiments",
              ].map((task) => (
                <label key={task} className="checklistItem">
                  <input type="checkbox" />
                  <span>{task}</span>
                </label>
              ))}
            </div>

            <div className="trackerActions">
              <button className="primaryAction" onClick={() => router.push("/")}>Back to Dashboard</button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
