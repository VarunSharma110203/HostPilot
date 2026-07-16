"use client";
import { MoreHorizontal, Trash2, Copy } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EventPlan } from "@/lib/types";
import { BudgetBar, StatusPill } from "./ui";
import { getSelectedItems, summarizeBudget } from "@/lib/menu";
import { deletePlan, duplicatePlan } from "@/lib/store";

export function EventCard({ plan, onRefresh }: { plan: EventPlan; onRefresh: () => void }) {
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);

  const selected = getSelectedItems(plan.menu);
  const budget = summarizeBudget(selected, plan.profile);
  const orderCount = selected.filter((i) => i.decision === "order").length;
  const cookCount = selected.filter((i) => i.decision === "cook").length;

  function handleDelete() {
    if (confirm(`Delete "${plan.name}"?`)) {
      deletePlan(plan.id);
      onRefresh();
    }
    setShowMenu(false);
  }

  function handleDuplicate() {
    duplicatePlan(plan.id);
    onRefresh();
    setShowMenu(false);
  }

  return (
    <div className="eventCard">
      <div className="eventCard-header">
        <div className="eventCard-title">
          <span className="eventCard-emoji">{plan.emoji}</span>
          <div>
            <h3 className="eventCard-name">{plan.name}</h3>
            <p className="eventCard-meta">
              {plan.profile.partyDate && `${plan.profile.partyDate} · `}
              {plan.profile.partyTime} · {plan.profile.guestCount} guests
            </p>
          </div>
        </div>
        <StatusPill status={plan.status} />
      </div>

      <BudgetBar total={budget.total} budget={plan.profile.budget} />
      <div className="eventCard-budgetRow">
        <span>₹{budget.total.toLocaleString("en-IN")} est.</span>
        <span className={`budgetStatus ${budget.status}`}>
          {budget.status === "under" ? "✓ On budget" : budget.status === "near" ? "⚠ Near limit" : "⚠ Over budget"}
        </span>
      </div>

      <div className="eventCard-split">
        <span>🛍️ {orderCount} to order</span>
        <span>🍳 {cookCount} to cook</span>
        <span>₹{Math.ceil(budget.total / Math.max(1, plan.profile.coHosts))} / host</span>
      </div>

      <div className="eventCard-actions">
        <button className="primaryAction eventCard-open" onClick={() => router.push(`/plan/${plan.id}`)}>
          Open Plan
        </button>
        <div className="moreMenuWrap">
          <button className="moreBtn" onClick={() => setShowMenu((s) => !s)} aria-label="More options">
            <MoreHorizontal size={18} />
          </button>
          {showMenu && (
            <div className="moreMenu">
              <button onClick={handleDuplicate}><Copy size={14} /> Duplicate</button>
              <button onClick={handleDelete} className="danger"><Trash2 size={14} /> Delete</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
