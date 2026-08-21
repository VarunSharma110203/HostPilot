"use client";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { swiggyFood } from "@/lib/swiggy-mock";
import { MenuItem, RestaurantOption } from "@/lib/types";
import { dishEmoji } from "@/lib/constants";

interface OrderCardProps {
  item: MenuItem;
  guestCount: number;
}

export function OrderCard({ item, guestCount }: OrderCardProps) {
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [source, setSource] = useState<"mcp" | "mock">("mock");

  useEffect(() => {
    let cancelled = false;

    async function loadRestaurants() {
      try {
        const response = await fetch("/api/swiggy/restaurants", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: item.name }),
        });

        if (response.ok) {
          const data = await response.json();
          const mapped = (data?.data?.restaurants ?? []).map((r: any) => ({
            id: r.id,
            name: r.name,
            rating: r.rating ?? "4.0",
            etaMinutes: r.etaMinutes ?? 30,
            priceEstimate: r.priceEstimate ?? item.swiggyEstimate,
            open: r.availabilityStatus !== "CLOSED" && r.availabilityStatus !== "UNAVAILABLE",
          }));
          if (!cancelled && mapped.length > 0) {
            setRestaurants(mapped);
            setSource("mcp");
            return;
          }
        }
      } catch {
        // fall back below
      }

      const fallback = await swiggyFood.searchRestaurants(item, guestCount);
      if (!cancelled) {
        setRestaurants(fallback);
        setSource("mock");
      }
    }

    loadRestaurants();
    return () => { cancelled = true; };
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

      <p className="mcpNote">{source === "mcp" ? "🔌 Real MCP: search_restaurants + get_addresses" : "🔌 Fallback mock: search_restaurants + get_addresses"}</p>
    </article>
  );
}