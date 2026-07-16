"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { getPlan, savePlan } from "@/lib/store";
import { EventPlan } from "@/lib/types";
import { getSelectedItems, summarizeBudget } from "@/lib/menu";
import { getRecipe } from "@/lib/recipes";
import { OrderCard } from "@/app/components/OrderCard";
import { BudgetBar } from "@/app/components/ui";

type TrackerStep = { label: string; done: boolean; active: boolean };

const FOOD_STEPS = ["Order placed", "Preparing", "Out for delivery", "Delivered"];
const IM_STEPS = ["Slot confirmed", "Being packed", "Out for delivery", "Delivered"];

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const [plan, setPlan] = useState<EventPlan | null>(null);
  const [ordered, setOrdered] = useState(false);
  const [foodStep, setFoodStep] = useState(0);
  const [imStep, setImStep] = useState(0);
  const [confetti, setConfetti] = useState(false);

  useEffect(() => {
    const loaded = getPlan(params.id as string);
    if (!loaded) { router.push("/"); return; }
    setPlan(loaded);
  }, [params.id, router]);

  const selected = useMemo(() => plan ? getSelectedItems(plan.menu) : [], [plan]);
  const orderItems = useMemo(() => selected.filter((i) => i.decision === "order"), [selected]);
  const cookItems = useMemo(() => selected.filter((i) => i.decision === "cook"), [selected]);
  const budget = useMemo(() => plan ? summarizeBudget(selected, plan.profile) : null, [selected, plan]);

  // Collect buy list
  const toBuy = useMemo(() => {
    if (!plan) return [];
    return cookItems.flatMap((item) => {
      const recipe = getRecipe(item, plan.profile.guestCount);
      return recipe.ingredients.filter((ing) => !plan.pantry[ing.key]);
    });
  }, [cookItems, plan]);

  function handlePlaceOrder() {
    if (!plan) return;
    setOrdered(true);
    setConfetti(true);
    savePlan({ ...plan, status: "ordered" });

    // Animate tracker steps every 3 seconds
    let fs = 0; let is = 0;
    const interval = setInterval(() => {
      fs = Math.min(fs + 1, FOOD_STEPS.length - 1);
      is = Math.min(is + 1, IM_STEPS.length - 1);
      setFoodStep(fs); setImStep(is);
      if (fs === FOOD_STEPS.length - 1 && is === IM_STEPS.length - 1) clearInterval(interval);
    }, 3000);

    setTimeout(() => setConfetti(false), 4000);
  }

  if (!plan || !budget) return <div className="loadingScreen">Loading…</div>;

  const perHost = Math.ceil(budget.total / Math.max(1, plan.profile.coHosts));

  function makeSteps(steps: string[], currentStep: number): TrackerStep[] {
    return steps.map((label, i) => ({
      label,
      done: i < currentStep,
      active: i === currentStep,
    }));
  }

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
      </header>

      <main className="workspaceMain checkoutMain">
        {/* ── Confetti ──────────────────────────────────────────── */}
        {confetti && (
          <div className="confettiWrap" aria-hidden="true">
            {Array.from({ length: 30 }).map((_, i) => (
              <div key={i} className={`confetti-piece piece-${i % 6}`} style={{ left: `${(i / 30) * 100}%`, animationDelay: `${i * 0.07}s` }} />
            ))}
          </div>
        )}

        {!ordered ? (
          /* ── Phase 1: Cart Review ─────────────────────────────── */
          <div className="cartReview">
            <div className="cartColumns">
              {/* Swiggy Food Cart */}
              <div className="cartColumn food">
                <div className="cartColumnHeader">
                  <h2>🛍️ Swiggy Food</h2>
                  <span className="cartTag orange">Food orders</span>
                </div>
                {orderItems.length === 0 ? (
                  <p className="cartEmpty">No items to order from Swiggy.</p>
                ) : (
                  <>
                    {orderItems.map((item) => (
                      <div className="cartItemRow" key={item.id}>
                        <span>{item.name}</span>
                        <span>₹{item.swiggyEstimate}</span>
                      </div>
                    ))}
                    <div className="cartSubtotal">
                      <span>Subtotal</span>
                      <strong>₹{budget.food.toLocaleString("en-IN")}</strong>
                    </div>
                    <div className="cartLine"><span>Platform fee</span><strong>₹25</strong></div>
                    <div className="cartLine"><span>Delivery fee</span><strong>₹49</strong></div>
                    {budget.food > 1000 && (
                      <p className="cartWarning">⚠ Orders above ₹1,000 need to be split across restaurants (Swiggy MCP v1 constraint).</p>
                    )}
                    <p className="mcpNote">🔌 Real MCP: place_food_order</p>
                  </>
                )}
              </div>

              {/* Instamart Cart */}
              <div className="cartColumn groceries">
                <div className="cartColumnHeader">
                  <h2>🛒 Instamart</h2>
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
                    <p className="mcpNote">🔌 Real MCP: search_products + checkout</p>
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
              <button className="primaryAction placeOrderBtn" onClick={handlePlaceOrder}>
                Place Mock Order 🎉
              </button>
              <p className="checkoutDisclaimer">
                This is a mock checkout. Real order placement requires Swiggy MCP OAuth 2.1 PKCE flow (Builders Club Phase 5A).
              </p>
            </div>
          </div>
        ) : (
          /* ── Phase 2: Order Tracker ───────────────────────────── */
          <div className="trackerPhase">
            <div className="trackerHero">
              <CheckCircle size={48} color="var(--instamart)" />
              <h2>Order placed! 🎉</h2>
              <p>Tracking your Swiggy and Instamart orders in real time.</p>
            </div>

            <div className="trackerGrid">
              <div className="trackerLane food">
                <h3>🛍️ Swiggy Food</h3>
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
                <h3>🛒 Instamart</h3>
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

            {/* Prep checklist during wait */}
            <div className="overviewCard trackerChecklist">
              <div className="overviewCard-header">✅ Party Prep Checklist</div>
              {["Set up the table and serving ware", "Keep cooked dishes warm", "Chill drinks and desserts", "Keep labels for Jain-safe dishes", "Set out chutneys and condiments"].map((task) => (
                <label key={task} className="checklistItem">
                  <input type="checkbox" />
                  <span>{task}</span>
                </label>
              ))}
            </div>

            <div className="trackerActions">
              <button className="primaryAction" onClick={() => router.push("/")}>
                ← Back to Dashboard
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
