import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { generateMenu } from "@/lib/menu";
import { MenuPlan, PartyProfile } from "@/lib/types";

const modelNames = ["gemini-2.5-flash", "gemini-2.0-flash"];

export async function POST(request: Request) {
  const profile = (await request.json()) as PartyProfile;

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ menu: generateMenu(profile), source: "mock" });
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    for (const modelName of modelNames) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(buildPrompt(profile));
        const text = result.response.text();
        const menu = normalizeMenu(JSON.parse(stripJsonFence(text)), profile);
        return NextResponse.json({ menu, source: "gemini", model: modelName });
      } catch (error) {
        console.warn(`Gemini model ${modelName} failed`, error);
      }
    }
    throw new Error("All Gemini model attempts failed.");
  } catch (error) {
    console.error("Gemini menu generation failed", error);
    return NextResponse.json({ menu: generateMenu(profile), source: "mock", warning: "Gemini failed; used fallback." });
  }
}

function buildPrompt(profile: PartyProfile) {
  return `
Generate an Indian party menu as strict JSON for this profile:
${JSON.stringify(profile, null, 2)}

Return exactly this shape:
{
  "Drinks": [items],
  "Starters": [items],
  "Mains": [items],
  "Breads": [items],
  "Desserts": [items],
  "Extras": [items]
}

Each category must have 4 or 5 items. Each item must include:
name, description, spice ("Mild"|"Medium"|"Hot"), veg (boolean),
jain ("safe"|"modifiable"|"unsafe"), glutenFree ("safe"|"modifiable"|"unsafe"),
culturalFit ("strong"|"ok"|"weak"), cookMinutes (number),
orderAvailability (number), budgetTier ("budget"|"standard"|"premium"),
swiggyEstimate (number), instamartEstimate (number).

Favor culturally specific, practical, Swiggy-orderable or Instamart-cookable dishes.
Do not include markdown. Return JSON only.
`;
}

function stripJsonFence(text: string) {
  return text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
}

function normalizeMenu(raw: unknown, profile: PartyProfile): MenuPlan {
  const fallback = generateMenu(profile);
  const categories = Object.keys(fallback) as Array<keyof MenuPlan>;
  const normalized = { ...fallback };

  for (const category of categories) {
    const items = Array.isArray((raw as Record<string, unknown>)?.[category]) ? ((raw as Record<string, unknown>)[category] as Array<Record<string, unknown>>) : [];
    if (!items.length) continue;
    normalized[category] = items.slice(0, 5).map((item, index) => ({
      id: `${category}-${index}-${String(item.name ?? "custom").toLowerCase().replaceAll(" ", "-")}`,
      category,
      name: String(item.name ?? fallback[category][index % fallback[category].length].name),
      description: String(item.description ?? fallback[category][index % fallback[category].length].description),
      spice: asOneOf(item.spice, ["Mild", "Medium", "Hot"], "Medium"),
      veg: Boolean(item.veg ?? true),
      jain: asOneOf(item.jain, ["safe", "modifiable", "unsafe"], "modifiable"),
      glutenFree: asOneOf(item.glutenFree, ["safe", "modifiable", "unsafe"], "modifiable"),
      culturalFit: asOneOf(item.culturalFit, ["strong", "ok", "weak"], "ok"),
      cookMinutes: Number(item.cookMinutes ?? 35),
      orderAvailability: Number(item.orderAvailability ?? 5),
      budgetTier: asOneOf(item.budgetTier, ["budget", "standard", "premium"], "standard"),
      decision: category === "Drinks" || category === "Breads" || index % 2 === 0 ? "cook" : "order",
      selected: index < (category === "Mains" ? 3 : 2),
      swiggyEstimate: Number(item.swiggyEstimate ?? Math.round(profile.guestCount * 60)),
      instamartEstimate: Number(item.instamartEstimate ?? Math.round(profile.guestCount * 35))
    }));
  }

  return normalized;
}

function asOneOf<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
