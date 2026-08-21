import { EventPlan } from "./types";

const STORAGE_KEY = "hostpilot_plans";
const USER_KEY = "hostpilot_user";

// ─── ID generation (no external dep needed for local-only MVP) ────────────────
export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ─── User ─────────────────────────────────────────────────────────────────────
export function getUserName(): string {
  if (typeof window === "undefined") return "there";
  return localStorage.getItem(USER_KEY) ?? "there";
}

export function setUserName(name: string) {
  localStorage.setItem(USER_KEY, name);
}

// ─── Plans ────────────────────────────────────────────────────────────────────
export function getPlans(): EventPlan[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as EventPlan[];
  } catch {
    return [];
  }
}

export function getPlan(id: string): EventPlan | undefined {
  return getPlans().find((p) => p.id === id);
}

export function savePlan(plan: EventPlan): void {
  const plans = getPlans().filter((p) => p.id !== plan.id);
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([...plans, { ...plan, updatedAt: new Date().toISOString() }])
  );
}

export function deletePlan(id: string): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(getPlans().filter((p) => p.id !== id))
  );
}

export function duplicatePlan(id: string): EventPlan | undefined {
  const original = getPlan(id);
  if (!original) return undefined;
  const copy: EventPlan = {
    ...original,
    id: newId(),
    name: `${original.name} (copy)`,
    status: "draft",
    foodOrders: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  savePlan(copy);
  return copy;
}
