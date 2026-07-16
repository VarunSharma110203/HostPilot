"use client";
import { Star } from "lucide-react";
import { useState, useEffect } from "react";
import { swiggyFood } from "@/lib/swiggy-mock";
import { MenuItem, RestaurantOption } from "@/lib/types";
import { dishEmoji } from "@/lib/constants";

interface OrderCardProps {
  item: MenuItem;
  guestCount: number;
}

export function OrderCard({ item, guestCount }: OrderCardProps) {
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);

  useEffect(() => {
    swiggyFood.searchRestaurants(item, guestCount).then(setRestaurants);
  }, [item, guestCount]);

  const portions = `${Math.max(1, Math.ceil(guestCount * 0.55))}–${Math.max(2, Math.ceil(guestCount * 0.75))}`;

  return (
    <article className="flowCard">
      <div className="flowHeader">
        <div>
          <span className="flowEmoji">{dishEmoji[item.name] ?? "🍽️"}</span>
          <h3>{item.name}</h3>
        </div>
        <strong className="portionNote">Order {portions} portions</strong>
      </div>

      <div className="restaurantList">
        {restaurants.length === 0 && <p className="loadingText">Searching restaurants…</p>}
        {restaurants.map((r) => (
          <div className="restaurantCard" key={r.id}>
            <div>
              <strong>{r.name}</strong>
              <span>
                <Star size={12} fill="currentColor" /> {r.rating} · {r.etaMinutes} min · ₹{r.priceEstimate}
              </span>
            </div>
            <button className="smallButton">Add</button>
          </div>
        ))}
      </div>

      {/* MCP boundary note — remove when real search_restaurants is wired */}
      <p className="mcpNote">🔌 Real MCP: search_restaurants + search_menu</p>
    </article>
  );
}
