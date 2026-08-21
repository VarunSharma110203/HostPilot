"use client";
import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { EventCard } from "./components/EventCard";
import { NewEventModal } from "./components/NewEventModal";
import { getPlans, getUserName, setUserName } from "@/lib/store";
import { EventPlan } from "@/lib/types";

export default function Dashboard() {
  const [plans, setPlans] = useState<EventPlan[]>([]);
  const [userName, setUserNameState] = useState("there");
  const [showWizard, setShowWizard] = useState(false);

  const refresh = useCallback(() => {
    const all = getPlans().sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    setPlans(all);
  }, []);

  useEffect(() => {
    setUserNameState(getUserName());
    refresh();
  }, [refresh]);

  function handleSetName() {
    const n = prompt("What should we call you?");
    if (n?.trim()) {
      setUserName(n.trim());
      setUserNameState(n.trim());
    }
  }

  const active = plans.filter((p) => p.status !== "completed");
  const past = plans.filter((p) => p.status === "completed");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const [swiggyAuth, setSwiggyAuth] = useState<{ connected: boolean } | null>(null);

  useEffect(() => {
    fetch("/api/auth/swiggy/status")
      .then((res) => res.json())
      .then((d) => setSwiggyAuth(d))
      .catch(() => setSwiggyAuth({ connected: false }));
  }, []);

  return (
    <>
      {/* Top nav */}
      <nav className="topNav">
        <div className="topNav-brand">
          <span className="topNav-logo">🍽️</span>
          <span className="topNav-wordmark">HostPilot</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {swiggyAuth?.connected ? (
            <span className="cartTag green">🟢 Swiggy Live</span>
          ) : (
            <a className="smallButton" href="/api/auth/swiggy/start?returnTo=/" style={{ textDecoration: "none", fontSize: "0.8rem", padding: "5px 10px" }}>
              Connect Swiggy
            </a>
          )}
          <button className="topNav-avatar" onClick={handleSetName} title="Set your name">
            {userName[0]?.toUpperCase() ?? "?"}
          </button>
        </div>
      </nav>

      <main className="dashMain">
        {/* Greeting strip */}
        <div className="greetingStrip">
          <div>
            <h1 className="greetingHeading">
              {greeting}, {userName} 👋
            </h1>
            <p className="greetingSubtitle">
              {active.length === 0
                ? "No active plans yet — start one below"
                : `You have ${active.length} active plan${active.length > 1 ? "s" : ""}`}
            </p>
          </div>
          <button className="primaryAction newPartyBtn" onClick={() => setShowWizard(true)}>
            <Plus size={18} /> New Party
          </button>
        </div>

        {/* Active plans */}
        {active.length > 0 && (
          <section className="plansSection">
            <h2 className="plansHeading">Active Plans</h2>
            <div className="plansGrid">
              {active.map((plan) => (
                <EventCard key={plan.id} plan={plan} onRefresh={refresh} />
              ))}
              <button className="addPlanCard" onClick={() => setShowWizard(true)}>
                <Plus size={24} />
                <span>Plan a new party</span>
              </button>
            </div>
          </section>
        )}

        {/* Empty state */}
        {plans.length === 0 && (
          <div className="dashEmptyState">
            <span className="dashEmptyEmoji">🎉</span>
            <h2>No parties planned yet</h2>
            <p>Tap below to plan your first event — menu, groceries, budget, everything.</p>
            <button className="primaryAction" onClick={() => setShowWizard(true)}>
              <Plus size={18} /> Plan your first party
            </button>
          </div>
        )}

        {/* Past plans */}
        {past.length > 0 && (
          <section className="plansSection">
            <h2 className="plansHeading">Past Events</h2>
            <div className="plansGrid">
              {past.map((plan) => (
                <EventCard key={plan.id} plan={plan} onRefresh={refresh} />
              ))}
            </div>
          </section>
        )}
      </main>

      {showWizard && <NewEventModal onClose={() => { setShowWizard(false); refresh(); }} />}
    </>
  );
}
