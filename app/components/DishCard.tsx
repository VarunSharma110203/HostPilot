"use client";
import { Check, ChefHat, IndianRupee, Plus, ShoppingBag } from "lucide-react";
import { dishEmoji } from "@/lib/constants";
import { Category, MenuItem, PartyProfile } from "@/lib/types";
import { Tag, VegDot } from "./ui";

// ─── Swiggy-style dish card for the Menu tab ─────────────────────────────────

interface DishCardProps {
  item: MenuItem;
  onToggleSelect: () => void;
  onToggleDecision: (d: "order" | "cook") => void;
}

export function DishCard({ item, onToggleSelect, onToggleDecision }: DishCardProps) {
  const price = item.decision === "order" ? item.swiggyEstimate : item.instamartEstimate;

  return (
    <article className={`dishCardV2 ${item.selected ? "selected" : ""}`}>
      {/* Top bar with Veg indicator and optional deselect button */}
      <div className="dishCardV2-top">
        <VegDot veg={item.veg} />
        {item.selected && (
          <button
            className="dishCardV2-deselect"
            onClick={onToggleSelect}
            aria-label={`Remove ${item.name}`}
          >
            ×
          </button>
        )}
      </div>

      <div className="dishCardV2-emoji">{dishEmoji[item.name] ?? "🍽️"}</div>
      <h3 className="dishCardV2-name">{item.name}</h3>
      
      {/* Price tag */}
      <div className="dishCardV2-price">
        <IndianRupee size={12} />
        <span>{price}</span>
      </div>

      <p className="dishCardV2-desc">{item.description}</p>

      <div className="dishCardV2-tags">
        {item.spice === "Hot" && <Tag value="🔥 Spicy" tone="warn" />}
        {item.jain === "safe" && <Tag value="🟢 Jain" tone="ok" />}
        {item.jain === "unsafe" && <Tag value="Onion/Garlic" tone="warn" />}
        <Tag value={item.budgetTier} />
      </div>

      {/* Bottom action container */}
      <div className="dishCardV2-actions">
        {item.selected ? (
          <div className="dishCardV2-decision">
            <button
              className={item.decision === "order" ? "active order" : ""}
              onClick={() => onToggleDecision("order")}
            >
              <ShoppingBag size={13} /> Order
            </button>
            <button
              className={item.decision === "cook" ? "active cook" : ""}
              onClick={() => onToggleDecision("cook")}
            >
              <ChefHat size={13} /> Cook
            </button>
          </div>
        ) : (
          <button className="dishCardV2-addBtn" onClick={onToggleSelect}>
            ADD +
          </button>
        )}
      </div>
    </article>
  );
}

// ─── Add-custom card ──────────────────────────────────────────────────────────
export function AddCustomCard({ category, profile, onAdd }: { category: Category; profile: PartyProfile; onAdd: (item: MenuItem) => void }) {
  function handleClick() {
    const name = window.prompt(`Add a custom ${category.toLowerCase()} item:`);
    if (!name?.trim()) return;
    onAdd({
      id: `${category}-custom-${Date.now()}`,
      category,
      name: name.trim(),
      description: "Custom item.",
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
      instamartEstimate: Math.round(profile.guestCount * 35),
    });
  }
  return (
    <button className="addCustomCard" onClick={handleClick}>
      <Plus size={18} />
      <span>Add custom</span>
    </button>
  );
}
