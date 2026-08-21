"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle, Link2 } from "lucide-react";
import { getPlan, savePlan } from "@/lib/store";
import { EventPlan } from "@/lib/types";
import { getSelectedItems, summarizeBudget } from "@/lib/menu";
import { getRecipe } from "@/lib/recipes";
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
  const [authStatus, setAuthStatus] = useState<string | null>(null);
  const [cartStatus, setCartStatus] = useState<string | null>(null);
  const [cartSummary, setCartSummary] = useState<{ totalAmount?: number; availablePaymentMethods?: string[] } | null>(null);
  const [placingCart, setPlacingCart] = useState(false);

  useEffect(() => {
    const loaded = getPlan(params.id as string);
    if (!loaded) {
      router.push("/");
      return;
    }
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

  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      try {
        const response = await fetch("/api/swiggy/cart");
        const data = await response.json();
        if (!cancelled && response.ok) {
          const totalAmount = data?.data?.cart?.totalAmount ?? data?.data?.cart?.bill?.totalAmount;
          const availablePaymentMethods = data?.data?.availablePaymentMethods ?? data?.data?.cart?.availablePaymentMethods ?? [];
          setCartSummary({ totalAmount, availablePaymentMethods });
        }
      } catch {
        if (!cancelled) setCartSummary(null);
      }
    }

    loadCart();
    return () => {
      cancelled = true;
    };
  }, []);

  function handlePlaceOrder() {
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

  async function placeInstamartOrder() {
    setPlacingCart(true);
    setCartStatus(null);
    try {
      const response = await fetch("/api/swiggy/checkout", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setCartStatus(data?.error?.message ?? "Checkout failed");
        return;
      }
      setCartStatus(data?.message ?? "Instamart order placed successfully");
    } catch {
      setCartStatus("Checkout failed");
    } finally {
      setPlacingCart(false);
    }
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
            <span>{authStatus === "connected" ? "Swiggy connected successfully." : `Swiggy auth status: ${authStatus}`}</span>
          </div>
        )}

        {cartStatus && (
          <div className={cartStatus.toLowerCase().includes("failed") || cartStatus.toLowerCase().includes("restrict") ? "voiceIntakeError" : "voiceIntakeHint"}>
            <span>{cartStatus}</span>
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
              <div className="cartColumn food">
                <div className="cartColumnHeader">
                  <h2>Swiggy Food</h2>
                  <span className="cartTag orange">Food orders</span>
                </div>
                {orderItems.length === 0 ? (
                  <p className="cartEmpty">No items to order from Swiggy.</p>
                ) : (
                  <>
                    {orderItems.map((item) => (
                      <div className="cartItemRow" key={item.id}>
                        <span>{item.name}</span>
                        <span>Rs {item.swiggyEstimate}</span>
                      </div>
                    ))}
                    <div className="cartSubtotal">
                      <span>Subtotal</span>
                      <strong>Rs {budget.food.toLocaleString("en-IN")}</strong>
                    </div>
                    <div className="cartLine"><span>Platform fee</span><strong>Rs 25</strong></div>
                    <div className="cartLine"><span>Delivery fee</span><strong>Rs 49</strong></div>
                    {budget.food > 1000 && (
                      <p className="cartWarning">Orders above Rs 1,000 need to be split across restaurants (Swiggy MCP v1 constraint).</p>
                    )}
                    <p className="mcpNote">Real MCP: place_food_order</p>
                  </>
                )}
              </div>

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
                      <strong>Rs {budget.groceries.toLocaleString("en-IN")}</strong>
                    </div>
                    <p className="mcpNote">Real MCP: search_products + update_cart</p>
                  </>
                )}
              </div>
            </div>

            <div className="checkoutSummary">
              <h3>Summary</h3>
              <BudgetBar total={budget.total} budget={plan.profile.budget} />
              <div className="summaryRows">
                <div><span>Swiggy Food</span><strong>Rs {budget.food.toLocaleString("en-IN")}</strong></div>
                <div><span>Instamart Groceries</span><strong>Rs {budget.groceries.toLocaleString("en-IN")}</strong></div>
                <div><span>Available methods</span><strong>{cartSummary?.availablePaymentMethods?.length ? cartSummary.availablePaymentMethods.join(", ") : "Cash"}</strong></div>
                <div className="summaryTotal"><span>Total</span><strong>Rs {budget.total.toLocaleString("en-IN")}</strong></div>
                <div><span>Per guest</span><strong>Rs {budget.perGuest}</strong></div>
                <div><span>Per co-host</span><strong>Rs {perHost}</strong></div>
              </div>
              <button className="primaryAction placeOrderBtn" onClick={placeInstamartOrder} disabled={placingCart}>
                {placingCart ? "Placing Instamart order..." : "Place Instamart order"}
              </button>
              <button className="smallButton wide" onClick={handlePlaceOrder} style={{ marginTop: 10 }}>
                Keep mock tracker
              </button>
              <p className="checkoutDisclaimer">
                This uses the authenticated Swiggy cart for checkout. Payment options come from the live MCP response.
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
