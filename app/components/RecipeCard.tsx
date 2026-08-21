"use client";
import { useEffect, useMemo, useState } from "react";
import { getRecipe } from "@/lib/recipes";
import { MenuItem } from "@/lib/types";
import { dishEmoji } from "@/lib/constants";

interface RecipeCardProps {
  item: MenuItem;
  guestCount: number;
  pantry: Record<string, boolean>;
  onToggle: (key: string) => void;
}

export function RecipeCard({ item, guestCount, pantry, onToggle }: RecipeCardProps) {
  const recipe = getRecipe(item, guestCount);
  const [productHints, setProductHints] = useState<Array<{ id: string; name: string; qty?: string; available?: boolean; substituteFor?: string }>>([]);
  const [cartStatus, setCartStatus] = useState<string | null>(null);
  const ingredientQuery = useMemo(() => recipe.ingredients.map((ing) => ing.name).join(" "), [recipe.ingredients]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        const response = await fetch("/api/swiggy/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: ingredientQuery }),
        });

        if (!response.ok) return;
        const data = await response.json();
        const products = (data?.data?.products ?? []) as Array<{ id: string; name: string; qty?: string; available?: boolean; substituteFor?: string }>;
        if (!cancelled) setProductHints(products.slice(0, 5));
      } catch {
        if (!cancelled) setProductHints([]);
      }
    }

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [ingredientQuery]);

  async function pushToInstamartCart() {
    setCartStatus("Updating cart...");
    try {
      const response = await fetch("/api/swiggy/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: recipe.ingredients.map((ing) => ({
            name: ing.name,
            qty: ing.qty,
          })),
        }),
      });

      if (!response.ok) {
        setCartStatus("Cart update failed");
        return;
      }

      setCartStatus("Instamart cart updated");
    } catch {
      setCartStatus("Cart update failed");
    }
  }

  return (
    <article className="flowCard">
      <div className="flowHeader">
        <div>
          <span className="flowEmoji">{dishEmoji[item.name] ?? "🍽️"}</span>
          <h3>{item.name}</h3>
        </div>
        <strong className="portionNote">{item.cookMinutes} min</strong>
      </div>

      <ol className="recipeSteps">
        {recipe.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <div className="ingredientList">
        {recipe.ingredients.map((ing) => (
          <label className={`ingredient ${pantry[ing.key] ? "checked" : ""}`} key={ing.key}>
            <input type="checkbox" checked={Boolean(pantry[ing.key])} onChange={() => onToggle(ing.key)} />
            <span>{ing.name}</span>
            <strong>{ing.qty}</strong>
          </label>
        ))}
      </div>

      {productHints.length > 0 && (
        <div className="instamartBox">
          <h3>🛒 Instamart matches</h3>
          {productHints.map((product) => (
            <div className="cartLine" key={product.id}>
              <span>
                {product.name}
                {product.available === false && product.substituteFor ? ` · substitute: ${product.substituteFor}` : ""}
              </span>
              <strong>{product.qty ?? ""}</strong>
            </div>
          ))}
        </div>
      )}

      <div className="voiceIntakeHint" style={{ marginTop: 12 }}>
        <span>{cartStatus ?? "Ready to sync ingredients to Instamart."}</span>
      </div>
      <button className="smallButton wide" onClick={pushToInstamartCart}>
        Push ingredients to Instamart cart
      </button>

      <p className="mcpNote">🔌 Real MCP: search_products + update_cart</p>
    </article>
  );
}
