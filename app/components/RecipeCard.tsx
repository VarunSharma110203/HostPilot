"use client";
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
            <input
              type="checkbox"
              checked={Boolean(pantry[ing.key])}
              onChange={() => onToggle(ing.key)}
            />
            <span>{ing.name}</span>
            <strong>{ing.qty}</strong>
          </label>
        ))}
      </div>

      {/* MCP boundary note — remove when real Instamart search_products is wired */}
      <p className="mcpNote">🔌 Real MCP: search_products + update_cart</p>
    </article>
  );
}
