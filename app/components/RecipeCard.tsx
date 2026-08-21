"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Loader, Plus, ShoppingCart } from "lucide-react";
import { getRecipe } from "@/lib/recipes";
import { MenuItem } from "@/lib/types";
import { dishEmoji } from "@/lib/constants";

interface RecipeCardProps {
  item: MenuItem;
  guestCount: number;
  pantry: Record<string, boolean>;
  onToggle: (key: string) => void;
}

type ProductMatch = {
  id: string;
  name: string;
  qty?: string;
  price?: number;
  available?: boolean;
  substituteFor?: string;
  ingredientName: string;
};

export function RecipeCard({ item, guestCount, pantry, onToggle }: RecipeCardProps) {
  const recipe = getRecipe(item, guestCount);
  const [productHints, setProductHints] = useState<ProductMatch[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [cartStatus, setCartStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Missing ingredients (not already in pantry)
  const missingIngredients = useMemo(
    () => recipe.ingredients.filter((ing) => !pantry[ing.key]),
    [recipe.ingredients, pantry]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadProductsForIngredients() {
      if (missingIngredients.length === 0) {
        setProductHints([]);
        return;
      }

      setLoadingMatches(true);
      const matches: ProductMatch[] = [];

      // Query top 3 missing ingredients individually so Instamart search returns precise matches
      const toSearch = missingIngredients.slice(0, 3);
      for (const ing of toSearch) {
        try {
          const resp = await fetch("/api/swiggy/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: ing.name }),
          });

          if (resp.ok) {
            const data = await resp.json();
            const raw = data?.data?.products || data?.data?.items || (Array.isArray(data?.data) ? data?.data : []);
            if (raw.length > 0) {
              const best = raw[0];
              matches.push({
                id: String(best.id || best.productId || best.spinId || `${ing.key}-match`),
                name: String(best.name || best.productName || ing.name),
                qty: String(best.qty || best.quantity || best.packSize || ing.qty),
                price: typeof best.price === "number" ? best.price : typeof best.mrp === "number" ? best.mrp : undefined,
                available: best.available !== false,
                substituteFor: best.substituteFor,
                ingredientName: ing.name,
              });
            }
          }
        } catch {
          // continue for next ingredient
        }
      }

      if (!cancelled) {
        setProductHints(matches);
        setLoadingMatches(false);
      }
    }

    loadProductsForIngredients();
    return () => { cancelled = true; };
  }, [missingIngredients]);

  async function pushToInstamartCart() {
    setSyncing(true);
    setCartStatus("Adding to Instamart cart…");
    try {
      const resp = await fetch("/api/swiggy/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: missingIngredients.map((ing) => ({
            name: ing.name,
            qty: ing.qty,
          })),
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setCartStatus(data?.error?.message ?? "Cart update failed (connect Swiggy for live sync)");
        return;
      }

      setCartStatus("✅ Instamart cart updated with missing items!");
    } catch {
      setCartStatus("Cart update failed. Check connection.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <article className="flowCard">
      <div className="flowHeader">
        <div>
          <span className="flowEmoji">{dishEmoji[item.name] ?? "🍽️"}</span>
          <h3>{item.name}</h3>
        </div>
        <strong className="portionNote">{item.cookMinutes} min cook</strong>
      </div>

      <ol className="recipeSteps">
        {recipe.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <div className="ingredientList">
        <p style={{ fontSize: "0.8rem", color: "var(--muted)", margin: "4px 0 8px" }}>
          Uncheck items you already have at home:
        </p>
        {recipe.ingredients.map((ing) => (
          <label className={`ingredient ${pantry[ing.key] ? "checked" : ""}`} key={ing.key}>
            <input type="checkbox" checked={Boolean(pantry[ing.key])} onChange={() => onToggle(ing.key)} />
            <span>{ing.name}</span>
            <strong>{ing.qty}</strong>
          </label>
        ))}
      </div>

      {loadingMatches && (
        <p className="loadingText" style={{ marginTop: 10 }}>
          <Loader size={12} className="spin" /> Searching Instamart inventory…
        </p>
      )}

      {productHints.length > 0 && (
        <div className="instamartBox" style={{ marginTop: 12 }}>
          <h3>🛒 Live Instamart Catalog Matches</h3>
          {productHints.map((product) => (
            <div className="cartLine" key={product.id}>
              <div>
                <strong>{product.name}</strong>
                <span style={{ fontSize: "0.75rem", color: "var(--muted)", display: "block" }}>
                  For: {product.ingredientName} {product.price ? `· ₹${product.price}` : ""}
                  {product.available === false ? " · (Out of stock — substitute suggested)" : ""}
                </span>
              </div>
              <span className="cartTag green">{product.available !== false ? "In stock" : "Substitute"}</span>
            </div>
          ))}
        </div>
      )}

      {cartStatus && (
        <div className={cartStatus.includes("failed") || cartStatus.includes("error") ? "voiceIntakeError" : "voiceIntakeHint"} style={{ marginTop: 12 }}>
          <span>{cartStatus}</span>
        </div>
      )}

      {missingIngredients.length > 0 ? (
        <button className="smallButton wide" onClick={pushToInstamartCart} disabled={syncing} style={{ marginTop: 10 }}>
          {syncing ? <><Loader size={12} className="spin" /> Syncing…</> : <><ShoppingCart size={14} /> Add {missingIngredients.length} missing items to Instamart cart</>}
        </button>
      ) : (
        <div className="pickedBanner" style={{ marginTop: 10 }}>
          <Check size={14} />
          <span>All ingredients checked off as available at home!</span>
        </div>
      )}

      <p className="mcpNote">🔌 Real MCP: search_products + update_cart</p>
    </article>
  );
}
