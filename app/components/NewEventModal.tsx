"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EVENT_EMOJIS } from "@/lib/constants";
import { generateMenu } from "@/lib/menu";
import { newId, savePlan } from "@/lib/store";
import { DietMode, EventPlan, MealType, PartyProfile } from "@/lib/types";
import { NumberField, Segmented, Stepper, TextField } from "./ui";

const STEP_LABELS = ["Basics", "Vibe", "Dietary"];

const defaultProfile: PartyProfile = {
  guestCount: 10,
  cuisine: "",
  dietMode: "Veg",
  mealType: "Dinner",
  theme: "",
  culture: "",
  description: "",
  budget: 4000,
  jainGuests: 0,
  glutenFreeGuests: 0,
  coHosts: 2,
  partyTime: "",
  partyDate: "",
  weather: "Pleasant",
};


export function NewEventModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎉");
  const [profile, setProfile] = useState<PartyProfile>(defaultProfile);
  const [generating, setGenerating] = useState(false);

  function set<K extends keyof PartyProfile>(key: K, value: PartyProfile[K]) {
    setProfile((p) => ({ ...p, [key]: value }));
  }

  async function handleGenerate() {
    setGenerating(true);
    let menu = generateMenu(profile);
    try {
      const res = await fetch("/api/generate-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        const data = await res.json();
        menu = data.menu;
      }
    } catch {
      // Gemini unavailable — use deterministic mock
    }

    const plan: EventPlan = {
      id: newId(),
      name: name.trim() || "My Party",
      emoji,
      status: "draft",
      profile,
      menu,
      pantry: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    savePlan(plan);
    // Land on Menu tab so user starts planning dishes immediately
    router.push(`/plan/${plan.id}?tab=menu`);
  }


  return (
    <div className="modalBackdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modalPanel" role="dialog" aria-modal="true" aria-label="New event wizard">
        {/* Dots progress */}
        <div className="wizardDots">
          {STEP_LABELS.map((label, i) => (
            <span key={label} className={`wizardDot ${i === step ? "active" : i < step ? "done" : ""}`} title={label} />
          ))}
        </div>
        <div className="wizardStepLabel">{STEP_LABELS[step]}</div>

        {/* Step 1 — Basics */}
        {step === 0 && (
          <div className="wizardBody">
            <h2>Name this event</h2>
            <TextField label="Event name" value={name} placeholder="Priya's Birthday, Client Dinner…" onChange={setName} />

            <label className="field">
              <span>Pick an emoji</span>
              <div className="emojiPicker">
                {EVENT_EMOJIS.map((e) => (
                  <button key={e} className={`emojiBtn ${emoji === e ? "active" : ""}`} onClick={() => setEmoji(e)}>
                    {e}
                  </button>
                ))}
              </div>
            </label>

            <label className="field">
              <span>Date</span>
              <input
                type="date"
                value={profile.partyDate}
                onChange={(e) => set("partyDate", e.target.value)}
              />
            </label>
            <label className="field">
              <span>Time</span>
              <input
                type="time"
                value={profile.partyTime}
                onChange={(e) => set("partyTime", e.target.value)}
              />
            </label>


            <label className="field">
              <span>Guests</span>
              <Stepper value={profile.guestCount} min={1} max={500} onChange={(v) => set("guestCount", v)} />
            </label>

            <label className="field">
              <span>Budget (₹)</span>
              <input
                type="number"
                min={500}
                value={profile.budget}
                onChange={(e) => set("budget", Number(e.target.value))}
                style={{ marginBottom: "8px" }}
              />
              <input
                type="range"
                min={500}
                max={100000}
                step={1000}
                value={Math.min(profile.budget, 100000)}
                onChange={(e) => set("budget", Number(e.target.value))}
                className="budgetSlider"
              />
            </label>

            <label className="field">
              <span>Co-hosts</span>
              <Stepper value={profile.coHosts} min={1} max={20} onChange={(v) => set("coHosts", v)} />
            </label>
          </div>
        )}

        {/* Step 2 — Vibe */}
        {step === 1 && (
          <div className="wizardBody">
            <h2>The vibe</h2>
            <TextField label="Cuisine" value={profile.cuisine} placeholder="Rajasthani, Italian, Thai…" onChange={(v) => set("cuisine", v)} />
            <TextField label="Cultural specificity" value={profile.culture} placeholder="Marwari, Pan-Indian…" onChange={(v) => set("culture", v)} />
            <TextField label="Theme" value={profile.theme} placeholder="Festive, Casual, Corporate…" onChange={(v) => set("theme", v)} />

            <label className="field"><span>Meal type</span></label>
            <Segmented options={["Lunch", "Dinner", "Brunch", "High Tea"] as const} value={profile.mealType as MealType} onChange={(v) => set("mealType", v)} />

            <label className="field"><span>Diet</span></label>
            <Segmented options={["Veg", "Mixed", "Non-veg"] as const} value={profile.dietMode as DietMode} onChange={(v) => set("dietMode", v)} />

            <label className="field"><span>Weather on the day</span></label>
            <div className="weatherPicker">
              {(["Hot", "Rainy", "Pleasant"] as const).map((w) => (
                <button key={w} className={`weatherBtn ${profile.weather === w ? "active" : ""}`} onClick={() => set("weather", w)}>
                  {w === "Hot" ? "☀️" : w === "Rainy" ? "🌧️" : "🌤️"} {w}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3 — Dietary */}
        {step === 2 && (
          <div className="wizardBody">
            <h2>Dietary needs</h2>
            <label className="field">
              <span>Jain guests</span>
              <Stepper value={profile.jainGuests} min={0} onChange={(v) => set("jainGuests", v)} />
            </label>
            <label className="field">
              <span>Gluten-free guests</span>
              <Stepper value={profile.glutenFreeGuests} min={0} onChange={(v) => set("glutenFreeGuests", v)} />
            </label>
            <label className="field">
              <span>Notes</span>
              <textarea value={profile.description} onChange={(e) => set("description", e.target.value)} placeholder="Any specific requests…" />
            </label>
          </div>
        )}

        {/* Navigation */}
        <div className="wizardNav">
          {step > 0 ? (
            <button className="wizardBack" onClick={() => setStep(step - 1)}>← Back</button>
          ) : (
            <button className="wizardBack" onClick={onClose}>Cancel</button>
          )}
          {step < 2 ? (
            <button className="primaryAction wizardNext" onClick={() => setStep(step + 1)}>
              Next →
            </button>
          ) : (
            <button className="primaryAction wizardNext" onClick={handleGenerate} disabled={generating}>
              {generating ? "Generating…" : "✨ Generate Menu"}
            </button>
          )}
        </div>

        <button className="modalClose" onClick={onClose} aria-label="Close">×</button>
      </div>
    </div>
  );
}
