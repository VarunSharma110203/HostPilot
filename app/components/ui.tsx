"use client";
import React from "react";

// ─── Primitive UI components shared across all routes ─────────────────────────

export function NumberField({ label, value, min = 0, onChange }: { label: string; value: number; min?: number; onChange: (v: number) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="number" min={min} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function TextField({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented">
      {options.map((opt) => (
        <button key={opt} className={value === opt ? "active" : ""} onClick={() => onChange(opt)}>
          {opt}
        </button>
      ))}
    </div>
  );
}

export function PanelTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="panelTitle">
      {icon}
      <h2>{title}</h2>
    </div>
  );
}

export function Tag({ value, tone = "neutral" }: { value: string; tone?: "neutral" | "ok" | "warn" }) {
  return <span className={`tag ${tone}`}>{value}</span>;
}

export function StatusLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="statusLine">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <div className="emptyState">{text}</div>;
}

export function VegDot({ veg }: { veg: boolean }) {
  return <span className={veg ? "vegDot" : "nonvegDot"} title={veg ? "Veg" : "Non-veg"} />;
}

export function BudgetBar({ total, budget }: { total: number; budget: number }) {
  const pct = Math.min(100, Math.round((total / Math.max(1, budget)) * 100));
  const color = pct > 100 ? "var(--danger)" : pct > 85 ? "#e8a000" : "var(--instamart)";
  return (
    <div className="budgetBar" title={`${pct}% of budget`}>
      <div className="budgetFill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  return <span className={`statusPill statusPill-${status}`}>{status}</span>;
}

export function Stepper({ value, onChange, min = 0, max = 999 }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <div className="stepper-control">
      <button onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>−</button>
      <span>{value}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>+</button>
    </div>
  );
}
