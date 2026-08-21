"use client";
import { CheckCircle, Loader, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { swiggyFood } from "@/lib/swiggy-mock";
import { MenuItem, RestaurantOption, SelectedFoodItem } from "@/lib/types";
import { dishEmoji } from "@/lib/constants";

interface OrderCardProps {
  item: MenuItem;
  guestCount: number;
  vegOnly?: boolean;
  /** Currently picked food order for this dish (if any) */
  picked?: SelectedFoodItem;
  /** Called when user clicks Add on a restaurant row */
  onPick: (picked: SelectedFoodItem) => void;
}

export function OrderCard({ item, guestCount, vegOnly, picked, onPick }: OrderCardProps) {
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [source, setSource] = useState<"mcp" | "mock">("mock");
  const [addingId, setAddingId] = useState<string | null>(null);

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
          const mapped = (data?.data?.restaurants ?? []).map((r: Record<string, unknown>) => ({
            id: String(r.id),
            name: String(r.name),
            rating: String(r.rating ?? "4.0"),
            etaMinutes: Number(r.etaMinutes ?? 30),
            priceEstimate: Number(r.priceEstimate ?? item.swiggyEstimate),
            open: r.availabilityStatus !== "CLOSED" && r.availabilityStatus !== "UNAVAILABLE",
          }));
          if (!cancelled && mapped.length > 0) {
            setRestaurants(mapped);
            setSource("mcp");
            return;
          }
        }
      } catch {
        // fall through to mock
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

  async function handleAdd(restaurant: RestaurantOption) {
    setAddingId(restaurant.id);
    try {
      // Search for this dish in the chosen restaurant's menu (scoped search)
      const resp = await fetch("/api/swiggy/menu-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: item.name,
          restaurantId: source === "mcp" ? restaurant.id : undefined,
          vegFilter: vegOnly ? 1 : undefined,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        const mcpItems: Array<{
          itemId: string;
          name: string;
          price: number;
          restaurantId: string;
          restaurantName: string;
        }> = data?.data?.items ?? [];

        // Try to find the best matching item in this restaurant
        const inThisRestaurant = mcpItems.find(
          (i) => source === "mock" || i.restaurantId === restaurant.id
        );

        if (inThisRestaurant) {
          const qty = Math.max(1, Math.ceil(guestCount * 0.6));
          onPick({
            menuItemId: item.id,
            menuItemName: item.name,
            restaurantId: inThisRestaurant.restaurantId,
            restaurantName: inThisRestaurant.restaurantName,
            swiggyItemId: inThisRestaurant.itemId,
            price: inThisRestaurant.price,
            qty,
          });
          return;
        }
      }
    } catch {
      // fall through to local estimate
    }

    // Fallback: use mock restaurant data with local estimate
    const qty = Math.max(1, Math.ceil(guestCount * 0.6));
    onPick({
      menuItemId: item.id,
      menuItemName: item.name,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      swiggyItemId: `mock-${restaurant.id}-${item.id}`,
      price: restaurant.priceEstimate,
      qty,
    });
  }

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

      {picked && (
        <div className="pickedBanner">
          <CheckCircle size={14} />
          <span>
            <strong>{picked.restaurantName}</strong> · ₹{picked.price} · qty {picked.qty}
          </span>
          <button className="smallButton" onClick={() => onPick({ ...picked, swiggyItemId: "" } as never)}>
            Change
          </button>
        </div>
      )}

      {!picked && (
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
              <button
                className="smallButton"
                disabled={addingId === r.id}
                onClick={() => handleAdd(r)}
              >
                {addingId === r.id ? <Loader size={12} className="spin" /> : "Add"}
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="mcpNote">
        {source === "mcp"
          ? "🔌 Real MCP: search_restaurants + search_menu"
          : "🔌 Mock fallback: connect Swiggy for live data"}
      </p>
    </article>
  );
}