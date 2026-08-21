"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Mic, MicOff, Sparkles } from "lucide-react";
import { EVENT_EMOJIS } from "@/lib/constants";
import { generateMenu } from "@/lib/menu";
import { newId, savePlan } from "@/lib/store";
import { DietMode, EventPlan, MealType, PartyProfile } from "@/lib/types";
import { Segmented, Stepper, TextField } from "./ui";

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

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

type WindowWithSpeech = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function NewEventModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🍽️");
  const [profile, setProfile] = useState<PartyProfile>(defaultProfile);
  const [generating, setGenerating] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceError, setVoiceError] = useState("");

  const speechApi = useMemo(() => {
    if (typeof window === "undefined") return null;
    const Ctor = (window as WindowWithSpeech).SpeechRecognition ?? (window as WindowWithSpeech).webkitSpeechRecognition;
    return Ctor ? new Ctor() : null;
  }, []);

  function set<K extends keyof PartyProfile>(key: K, value: PartyProfile[K]) {
    setProfile((p) => ({ ...p, [key]: value }));
  }

  function applyTranscript(text: string) {
    const normalized = text.toLowerCase();
    setVoiceTranscript(text);
    setVoiceError("");

    const guestsMatch = normalized.match(/(\d+)\s+(guests?|people|pax|friends?)/);
    if (guestsMatch) set("guestCount", Number(guestsMatch[1]));

    const budgetMatch = normalized.match(/(?:budget|spend|under)\s*(?:of)?\s*(?:rs\.?|inr|rupees)?\s*(\d+(?:,\d{3})*(?:\.\d+)?)/);
    if (budgetMatch) set("budget", Number(budgetMatch[1].replaceAll(",", "")));

    if (normalized.includes("jain")) set("jainGuests", Math.max(profile.jainGuests, 1));
    if (normalized.includes("gluten free") || normalized.includes("gluten-free")) set("glutenFreeGuests", Math.max(profile.glutenFreeGuests, 1));
    if (normalized.includes("veg only") || normalized.includes("vegetarian")) set("dietMode", "Veg");
    if (normalized.includes("non veg") || normalized.includes("non-veg")) set("dietMode", "Non-veg");
    if (normalized.includes("mixed")) set("dietMode", "Mixed");

    if (normalized.includes("lunch")) set("mealType", "Lunch");
    if (normalized.includes("dinner")) set("mealType", "Dinner");
    if (normalized.includes("brunch")) set("mealType", "Brunch");
    if (normalized.includes("high tea") || normalized.includes("tea")) set("mealType", "High Tea");

    if (normalized.includes("rain")) set("weather", "Rainy");
    if (normalized.includes("hot")) set("weather", "Hot");
    if (normalized.includes("pleasant") || normalized.includes("clear")) set("weather", "Pleasant");

    const cuisineHints = ["rajasthani", "north indian", "south indian", "italian", "thai", "mexican", "gujarati", "punjabi", "chinese", "continental"];
    const foundCuisine = cuisineHints.find((hint) => normalized.includes(hint));
    if (foundCuisine) set("cuisine", foundCuisine.replace(/\b\w/g, (c) => c.toUpperCase()));

    const themeHints = ["festive", "casual", "corporate", "birthday", "anniversary", "house party"];
    const foundTheme = themeHints.find((hint) => normalized.includes(hint));
    if (foundTheme) set("theme", foundTheme.replace(/\b\w/g, (c) => c.toUpperCase()));

    if (!name.trim()) {
      const eventHint = normalized.match(/birthday|anniversary|house party|dinner|brunch/);
      if (eventHint) setName(eventHint[0].replace(/\b\w/g, (c) => c.toUpperCase()) + " Party");
    }
  }

  function startVoiceIntake() {
    if (!speechApi) {
      setVoiceError("Voice input is not supported in this browser.");
      return;
    }

    setVoiceActive(true);
    setVoiceError("");
    setVoiceTranscript("");

    speechApi.lang = "en-IN";
    speechApi.interimResults = true;
    speechApi.continuous = false;
    speechApi.onresult = (event) => {
      const text = Array.from(event.results).map((result) => result[0].transcript).join(" ");
      applyTranscript(text);
    };
    speechApi.onerror = () => {
      setVoiceActive(false);
      setVoiceError("Could not hear clearly. Try again or fill the fields manually.");
    };
    speechApi.onend = () => setVoiceActive(false);
    speechApi.start();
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
      // Deterministic fallback stays available.
    }

    const plan: EventPlan = {
      id: newId(),
      name: name.trim() || "My Party",
      emoji,
      status: "draft",
      profile,
      menu,
      pantry: {},
      foodOrders: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    savePlan(plan);
    router.push(`/plan/${plan.id}?tab=menu`);
  }

  return (
    <div className="modalBackdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modalPanel" role="dialog" aria-modal="true" aria-label="New event wizard">
        <div className="wizardDots">
          {STEP_LABELS.map((label, i) => (
            <span key={label} className={`wizardDot ${i === step ? "active" : i < step ? "done" : ""}`} title={label} />
          ))}
        </div>
        <div className="wizardStepLabel">{STEP_LABELS[step]}</div>

        {step === 0 && (
          <div className="wizardBody">
            <h2>Name this event</h2>
            <TextField label="Event name" value={name} placeholder="Priya's Birthday, Client Dinner..." onChange={setName} />

            <div className="voiceIntakeCard">
              <div className="voiceIntakeHeader">
                <div>
                  <span className="voiceIntakeKicker">Free voice intake</span>
                  <h3>Tell HostPilot what you need</h3>
                </div>
                <button className="smallButton" onClick={startVoiceIntake} type="button">
                  {voiceActive ? <MicOff size={14} /> : <Mic size={14} />}
                  {voiceActive ? "Listening" : "Speak now"}
                </button>
              </div>
              <p className="voiceIntakeCopy">
                Say the basics in one sentence, like "20 people, dinner, veg, Gujarati, budget 8000, Jain guests 2".
                We will fill the form from your words.
              </p>
              {voiceTranscript && <p className="voiceIntakeTranscript">"{voiceTranscript}"</p>}
              {voiceError && <p className="voiceIntakeError">{voiceError}</p>}
            </div>

            <label className="field">
              <span>Pick an emoji</span>
              <div className="emojiPicker">
                {EVENT_EMOJIS.map((e) => (
                  <button key={e} className={`emojiBtn ${emoji === e ? "active" : ""}`} onClick={() => setEmoji(e)} type="button">
                    {e}
                  </button>
                ))}
              </div>
            </label>

            <div className="voiceIntakeHint">
              <Sparkles size={14} />
              <span>HostPilot will turn this into a menu, Instamart list, and Swiggy order plan.</span>
            </div>

            <label className="field">
              <span>Date</span>
              <input type="date" value={profile.partyDate} onChange={(e) => set("partyDate", e.target.value)} />
            </label>
            <label className="field">
              <span>Time</span>
              <input type="time" value={profile.partyTime} onChange={(e) => set("partyTime", e.target.value)} />
            </label>

            <label className="field">
              <span>Guests</span>
              <Stepper value={profile.guestCount} min={1} max={500} onChange={(v) => set("guestCount", v)} />
            </label>

            <label className="field">
              <span>Budget</span>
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

        {step === 1 && (
          <div className="wizardBody">
            <h2>The vibe</h2>
            <TextField label="Cuisine" value={profile.cuisine} placeholder="Rajasthani, Italian, Thai..." onChange={(v) => set("cuisine", v)} />
            <TextField label="Cultural specificity" value={profile.culture} placeholder="Marwari, Pan-Indian..." onChange={(v) => set("culture", v)} />
            <TextField label="Theme" value={profile.theme} placeholder="Festive, Casual, Corporate..." onChange={(v) => set("theme", v)} />

            <label className="field"><span>Meal type</span></label>
            <Segmented options={["Lunch", "Dinner", "Brunch", "High Tea"] as const} value={profile.mealType as MealType} onChange={(v) => set("mealType", v)} />

            <label className="field"><span>Diet</span></label>
            <Segmented options={["Veg", "Mixed", "Non-veg"] as const} value={profile.dietMode as DietMode} onChange={(v) => set("dietMode", v)} />

            <label className="field"><span>Weather on the day</span></label>
            <div className="weatherPicker">
              {(["Hot", "Rainy", "Pleasant"] as const).map((w) => (
                <button key={w} className={`weatherBtn ${profile.weather === w ? "active" : ""}`} onClick={() => set("weather", w)} type="button">
                  {w}
                </button>
              ))}
            </div>
          </div>
        )}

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
              <textarea value={profile.description} onChange={(e) => set("description", e.target.value)} placeholder="Any specific requests..." />
            </label>
          </div>
        )}

        <div className="wizardNav">
          {step > 0 ? (
            <button className="wizardBack" onClick={() => setStep(step - 1)} type="button">Back</button>
          ) : (
            <button className="wizardBack" onClick={onClose} type="button">Cancel</button>
          )}
          {step < 2 ? (
            <button className="primaryAction wizardNext" onClick={() => setStep(step + 1)} type="button">
              Next
            </button>
          ) : (
            <button className="primaryAction wizardNext" onClick={handleGenerate} disabled={generating} type="button">
              {generating ? "Generating..." : "Generate Menu"}
            </button>
          )}
        </div>

        <button className="modalClose" onClick={onClose} aria-label="Close" type="button">x</button>
      </div>
    </div>
  );
}
