import { MenuItem } from "./types";

export type RecipeIngredient = { name: string; qty: string; key: string };
export type Recipe = { ingredients: RecipeIngredient[]; steps: string[] };

function normalizeDishName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// ─── Ingredient Scaling Engine Helpers ────────────────────────────────────────

function getLinearQty(scale: number, baseVal: number, unit: string): string {
  const qty = Number((baseVal * scale).toFixed(1));
  return `${qty} ${unit}`;
}

function getSublinearQty(scale: number, baseVal: number, unit: string): string {
  // Liquids/Fats scale slower as batch size increases
  const power = Math.pow(scale, 0.75);
  const qty = Number((baseVal * power).toFixed(1));
  return `${qty} ${unit}`;
}

function getAromaticQty(scale: number, baseVal: number, unit: string): string {
  // Spices & salts scale logarithmically/square-root to prevent over-seasoning
  const root = Math.sqrt(scale);
  const qty = Number((baseVal * root).toFixed(1));
  return `${qty} ${unit}`;
}

function getGarnishQty(scale: number, unit: string): string {
  // Fixed/discrete items like bunches of fresh herbs
  if (scale <= 1.2) return `1 ${unit}`;
  if (scale <= 2.8) return `2 ${unit}`;
  return `3 ${unit}`;
}

// ─── Recipe retrieval with accurate scaling rules ────────────────────────────

export function getRecipe(item: MenuItem, guests: number): Recipe {
  const scale = Math.max(0.5, guests / 10); // scale = 1 for 10 guests (standard base)
  const key = normalizeDishName(item.name);
  const recipe = (ingredients: RecipeIngredient[], steps: string[]): Recipe => ({ ingredients, steps });
  const withKey = (name: string, qty: string): RecipeIngredient => ({ name, qty, key: `${item.name}-${name.toLowerCase()}` });

  if (key.includes("chaas") || key.includes("chach") || key.includes("buttermilk")) {
    return recipe(
      [
        withKey("Curd", getLinearQty(scale, 1, "kg")),
        withKey("Chilled water", getLinearQty(scale, 1.5, "L")),
        withKey("Roasted cumin powder", getAromaticQty(scale, 1, "small pack")),
        withKey("Black salt", getAromaticQty(scale, 1, "small pack")),
        withKey("Mint or coriander", getGarnishQty(scale, "bunch")),
      ],
      ["Whisk curd until smooth, then dilute with chilled water.", "Season with roasted cumin, black salt, and a little regular salt.", "Chill until service and garnish with mint or coriander."]
    );
  }
  if (key.includes("jaljeera")) {
    return recipe(
      [
        withKey("Jaljeera powder", getAromaticQty(scale, 1, "pack")),
        withKey("Mint", getGarnishQty(scale, "bunch")),
        withKey("Lemons", getLinearQty(scale, 6, "pcs")),
        withKey("Soda or chilled water", getLinearQty(scale, 2, "L")),
      ],
      ["Mix jaljeera powder with chilled water and lemon juice.", "Crush mint lightly and stir it in.", "Keep cold; add soda just before guests arrive."]
    );
  }
  if (key.includes("aam") || key.includes("panna")) {
    return recipe(
      [
        withKey("Raw mango", getLinearQty(scale, 4, "pcs")),
        withKey("Sugar or jaggery", getLinearQty(scale, 250, "g")),
        withKey("Roasted cumin powder", getAromaticQty(scale, 1, "small pack")),
        withKey("Mint", getGarnishQty(scale, "bunch")),
      ],
      ["Boil or pressure-cook raw mangoes until soft.", "Blend pulp with sugar, roasted cumin, black salt, and water.", "Chill the concentrate and dilute with cold water before serving."]
    );
  }
  if (key.includes("dalbaati") || key.includes("dalbaatichurma")) {
    return recipe(
      [
        { name: "Wheat atta", qty: getLinearQty(scale, 1, "kg"), key: `${item.name}-atta` },
        { name: "Toor/moong dal", qty: getLinearQty(scale, 500, "g"), key: `${item.name}-dal` },
        { name: "Ghee", qty: getSublinearQty(scale, 250, "ml"), key: `${item.name}-ghee` },
        { name: "Jaggery/sugar", qty: getLinearQty(scale, 250, "g"), key: `${item.name}-sugar` },
      ],
      ["Soak and cook dal with turmeric and salt until soft.", "Knead stiff baati dough with atta, ghee, ajwain, and water.", "Bake or air-fry baati until crisp, then dip lightly in ghee.", "Crush some baati with ghee and jaggery for churma."]
    );
  }
  if (key.includes("ker") || key.includes("sangri")) {
    return recipe(
      [
        { name: "Ker sangri mix", qty: getLinearQty(scale, 250, "g"), key: `${item.name}-main` },
        { name: "Mustard oil", qty: getSublinearQty(scale, 100, "ml"), key: `${item.name}-oil` },
        { name: "Rajasthani dry masala", qty: getAromaticQty(scale, 1, "pouch"), key: `${item.name}-masala` },
        { name: "Amchur", qty: getAromaticQty(scale, 1, "pack"), key: `${item.name}-amchur` },
      ],
      ["Soak ker sangri in warm water, then rinse well.", "Cook with mustard oil, dry spices, and amchur.", "Keep it semi-dry so it works as a thali side."]
    );
  }
  if (key.includes("gatte")) {
    return recipe(
      [
        withKey("Besan", getLinearQty(scale, 500, "g")),
        withKey("Curd", getLinearQty(scale, 500, "g")),
        withKey("Ghee or oil", getSublinearQty(scale, 100, "ml")),
        withKey("Rajasthani masala", getAromaticQty(scale, 1, "pouch")),
      ],
      ["Make a firm besan dough with spices and a little oil.", "Boil dough logs, slice into gatte, and reserve cooking water.", "Simmer gatte in a curd-based gravy until thick."]
    );
  }
  if (key.includes("dhokla")) {
    return recipe(
      [
        withKey("Besan", getLinearQty(scale, 500, "g")),
        withKey("Curd", getLinearQty(scale, 500, "g")),
        withKey("Eno fruit salt", getAromaticQty(scale, 1, "small pack")),
        withKey("Mustard seeds", getAromaticQty(scale, 1, "small pack")),
        withKey("Green chillies", getAromaticQty(scale, 100, "g")),
        withKey("Curry leaves", getGarnishQty(scale, "bunch")),
      ],
      ["Whisk besan, curd, water, salt, turmeric, and ginger-green chilli paste into a smooth batter.", "Fold in Eno just before steaming so the dhokla stays soft.", "Steam until set, then temper mustard seeds, curry leaves, and chillies in a little oil.", "Cut into squares and garnish with coriander or grated coconut."]
    );
  }
  if (key.includes("roti") || key.includes("baati") || key.includes("phulka") || key.includes("naan") || key.includes("puri")) {
    const isMissi = key.includes("missi");
    const isBajra = key.includes("bajra");
    return recipe(
      [
        withKey(isBajra ? "Bajra flour" : isMissi ? "Besan" : "Wheat atta", isMissi ? getLinearQty(scale, 700, "g") : getLinearQty(scale, 1, "kg")),
        ...(isMissi ? [withKey("Wheat atta", getLinearQty(scale, 300, "g"))] : []),
        withKey("Ghee", getSublinearQty(scale, 150, "ml")),
        withKey("Ajwain", getAromaticQty(scale, 1, "small pack")),
        withKey(isMissi ? "Kasuri methi" : "Curd", isMissi ? getAromaticQty(scale, 1, "small pack") : getLinearQty(scale, 250, "g")),
      ],
      [isMissi ? "Mix besan, wheat atta, ajwain, kasuri methi, chilli, turmeric, and salt." : "Knead dough with flour, salt, and enough water or curd.", "Rest the dough for 20 minutes.", "Roll and cook fresh close to service; brush with ghee."]
    );
  }
  if (key.includes("pakode") || key.includes("vada") || key.includes("tikki") || key.includes("samosa") || key.includes("kachori")) {
    return recipe(
      [
        withKey(key.includes("paneer") ? "Paneer" : "Potato or dal filling", getLinearQty(scale, 500, "g")),
        withKey("Besan or maida", getLinearQty(scale, 500, "g")),
        withKey("Frying oil", getSublinearQty(scale, 1, "L")),
        withKey("Green chutney", getAromaticQty(scale, 1, "pack")),
      ],
      ["Prepare filling and adjust spice level for guests.", "Shape or batter the starter pieces.", "Fry in batches 30-45 minutes before serving so they stay crisp."]
    );
  }
  if (key.includes("ghevar")) {
    return recipe(
      [
        withKey("Maida", getLinearQty(scale, 500, "g")),
        withKey("Ghee", getSublinearQty(scale, 250, "ml")),
        withKey("Sugar", getLinearQty(scale, 500, "g")),
        withKey("Rabri", getLinearQty(scale, 500, "g")),
        withKey("Pistachio or almond slivers", getGarnishQty(scale, "pack")),
      ],
      ["Make a thin chilled batter with maida, ghee, and cold water.", "Pour batter carefully into hot ghee or oil to form lace-like discs.", "Dip briefly in sugar syrup and top with rabri and nuts."]
    );
  }
  if (key.includes("malpua")) {
    return recipe(
      [
        withKey("Maida", getLinearQty(scale, 500, "g")),
        withKey("Semolina", getLinearQty(scale, 250, "g")),
        withKey("Milk", getLinearQty(scale, 1, "L")),
        withKey("Sugar", getLinearQty(scale, 500, "g")),
        withKey("Fennel seeds", getAromaticQty(scale, 1, "small pack")),
      ],
      ["Make a pourable batter with maida, semolina, milk, fennel, and a little sugar.", "Rest the batter so the semolina softens.", "Shallow-fry small malpuas and dip them in warm sugar syrup."]
    );
  }
  if (key.includes("laddoo") || key.includes("halwa") || key.includes("jamun")) {
    return recipe(
      [
        withKey("Maida or atta", getLinearQty(scale, 500, "g")),
        withKey("Ghee", getSublinearQty(scale, 250, "ml")),
        withKey("Sugar", getLinearQty(scale, 500, "g")),
        withKey("Cardamom and nuts", getAromaticQty(scale, 1, "pack")),
      ],
      ["Prepare the batter or base mixture.", "Cook or fry until golden and aromatic.", "Finish with sugar syrup, ghee, cardamom, and nuts."]
    );
  }
  if (key.includes("raita")) {
    return recipe(
      [
        withKey("Curd", getLinearQty(scale, 1, "kg")),
        withKey("Boondi", getLinearQty(scale, 250, "g")),
        withKey("Roasted cumin powder", getAromaticQty(scale, 1, "small pack")),
        withKey("Coriander", getGarnishQty(scale, "bunch")),
      ],
      ["Whisk curd with salt and roasted cumin.", "Add boondi shortly before serving so it keeps texture.", "Chill and garnish with coriander."]
    );
  }
  if (key.includes("papad")) {
    return recipe(
      [
        withKey("Papad", getLinearQty(scale * 2, 10, "pcs")),
        withKey("Chaat masala", getAromaticQty(scale, 1, "small pack")),
        withKey("Cucumber", getLinearQty(scale, 2, "pcs")),
        withKey("Tomato", getLinearQty(scale, 4, "pcs")),
        withKey("Coriander", getGarnishQty(scale, "bunch")),
      ],
      ["Roast papads close to service so they stay crisp.", "For masala papad, top with finely chopped tomato, cucumber, coriander, and chaat masala.", "Keep toppings separate until serving to avoid soggy papad."]
    );
  }
  if (key.includes("lehsun") || key.includes("garlic") || key.includes("chutney")) {
    return recipe(
      [
        withKey("Garlic cloves", getLinearQty(scale, 250, "g")),
        withKey("Dry red chillies", getAromaticQty(scale, 100, "g")),
        withKey("Mustard oil", getSublinearQty(scale, 150, "ml")),
        withKey("Lemon", getLinearQty(scale, 4, "pcs")),
        withKey("Cumin", getAromaticQty(scale, 1, "small pack")),
      ],
      ["Soak dry red chillies in warm water until soft.", "Blend chillies with garlic, cumin, salt, and lemon juice.", "Temper lightly with mustard oil and store chilled until serving."]
    );
  }
  if (item.category === "Drinks") {
    return recipe(
      [
        withKey("Base drink ingredient", getLinearQty(scale, 1, "pack")),
        withKey("Chilled water or milk", getLinearQty(scale, 2, "L")),
        withKey("Sugar or salt", getLinearQty(scale, 1, "pack")),
        withKey("Mint or garnish", getGarnishQty(scale, "bunch")),
      ],
      ["Mix the drink base with chilled liquid.", "Balance sweetness, salt, or spice.", "Keep cold and garnish just before serving."]
    );
  }
  return recipe(
    [
      withKey("Main ingredient", getLinearQty(scale, 500, "g")),
      withKey("Cooking oil or ghee", getSublinearQty(scale, 100, "ml")),
      withKey("Dish-specific spices", getAromaticQty(scale, 1, "pack")),
      withKey("Fresh garnish", getGarnishQty(scale, "bunch")),
    ],
    [`Prep the main ingredient for ${item.name}.`, "Cook with the right spice base for the dish.", "Finish close to service and hold at the right temperature."]
  );
}
