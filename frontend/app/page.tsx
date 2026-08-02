"use client";

import { FormEvent, useMemo, useState } from "react";

const sliderMeta = {
  dailySittingHours: { min: 0, max: 16, step: 0.5 },
  breakCountPerDay: { min: 0, max: 15, step: 0.5 },
  yearsExperience: { min: 0, max: 40, step: 0.5 },
  sleepHours: { min: 0, max: 12, step: 0.5 },
  age: { min: 18, max: 70, step: 1 },
  typingHoursPerDay: { min: 0, max: 14, step: 0.5 },
} as const;

type Result = { riskLevel: string; confidence: number; probabilities: Record<string, number>; modelName: string; emailStatus: "sent" | "not_requested" | "not_configured" | "invalid_email" | "failed" };
type HistoryEntry = { id: number; createdAt: string; riskLevel: string; riskPercent: number };
type Values = Record<string, string | number>;

const initialValues: Values = {
  age: 30, dailySittingHours: 8, breakCountPerDay: 3, yearsExperience: 5,
  sleepHours: 7, typingHoursPerDay: 6, painLevel: 4, gender: "Male",
  posture: "Good", keyboardType: "Standard", deviceType: "Laptop",
  doesStretching: "Yes", jobRole: "Junior Dev", email: "",
};

const sliders = [
  ["dailySittingHours", "Daily Sitting Hours", "🪑", 0, 16, "hours"],
  ["breakCountPerDay", "Breaks Per Day", "☕", 0, 15, "breaks"],
  ["yearsExperience", "Programming Experience", "⌘", 0, 40, "years"],
  ["sleepHours", "Sleep Hours", "☾", 0, 12, "hours"],
  ["age", "Age", "◉", 18, 70, "years"],
  ["typingHoursPerDay", "Typing Hours Per Day", "⌨", 0, 14, "hours"],
] as const;

const choices = [
  ["posture", "Sitting Posture", [["Good", "✓ Good"], ["Poor", "⚠ Poor"]]],
  ["doesStretching", "Does Stretching", [["No", "✕ Never"], ["Yes", "★ Regularly"]]],
  ["keyboardType", "Keyboard Type", [["Standard", "▰ Standard"], ["Ergonomic", "⌨ Ergonomic"]]],
  ["gender", "Gender", [["Male", "♂ Male"], ["Female", "♀ Female"]]],
  ["deviceType", "Device Type", [["Desktop", "▣ Desktop"], ["Laptop", "▰ Laptop"]]],
  ["jobRole", "Job Role", [["Student", "🎓 Student"], ["Junior Dev", "🧑‍💻 Junior"], ["Senior Dev", "🧑‍💼 Senior"], ["Freelancer", "🧳 Freelancer"]]],
] as const;

const bodyHotspots = [
  { id: "neck", label: "الرقبة", top: "11%", left: "51%" },
  { id: "shoulder", label: "الكتف", top: "24%", left: "72%" },
  { id: "wrist", label: "الرسغ", top: "57%", left: "74%" },
  { id: "lowerBack", label: "الظهر", top: "62%", left: "43%" },
] as const;

function riskDetails(values: Values, result: Result | null) {
  const risks = [
    Number(values.dailySittingHours) >= 8 && "Long sitting hours (8+ hours)",
    values.posture === "Poor" && "Poor sitting posture",
    Number(values.sleepHours) < 6 && "Insufficient sleep (under 6 hours)",
    Number(values.breakCountPerDay) < 3 && "Too few breaks per day",
  ].filter(Boolean) as string[];
  const tips = [
    values.posture === "Poor" ? "Adjust your screen and chair position" : "Maintain an upright sitting posture",
    values.keyboardType === "Standard" ? "Consider an ergonomic keyboard" : "Keep using an ergonomic keyboard",
    Number(values.sleepHours) < 7 ? "Aim for 7 to 8 hours of sleep" : "Stay consistent with your sleep schedule",
    "Take a short break every 45–60 minutes",
  ];
  return { risks: risks.length ? risks : ["No clear high-risk factors from the current data"], tips, confidence: result ? Math.round(result.confidence * 100) : 0 };
}

export default function Home() {
  const [values, setValues] = useState<Values>(initialValues);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState<"prediction" | "history" | "tips">("prediction");
  const [activeView, setActiveView] = useState<"assessment" | "history" | "tips">("assessment");
  const [activeArea, setActiveArea] = useState<string>("Neck");
  const details = useMemo(() => riskDetails(values, result), [values, result]);
  const isHigh = result?.riskLevel === "High";
  // The risk gauge shows P(High), while confidence is its complementary safe probability.
  const riskPercent = result ? Math.round((result.probabilities.High ?? (isHigh ? result.confidence : 1 - result.confidence)) * 100) : 0;
  const confidencePercent = result ? 100 - riskPercent : 0;
  const confidenceAngle = Math.round(confidencePercent * 3.6);
  const riskAngle = Math.round(Math.max(10, riskPercent) * 1.8);
  // The deployed classifier is binary; use a neutral display band for uncertain scores.
  const riskBand = riskPercent >= 65 ? "High" : riskPercent <= 35 ? "Low" : "Medium";
  const currentRiskLabel = result ? `${riskBand} Risk` : "—";
  const currentConfidenceLabel = result ? (confidencePercent >= 70 ? "High" : confidencePercent >= 40 ? "Medium" : "Low") : "—";
  const currentRiskPercent = result ? `${riskPercent}%` : "—";
  const currentConfidencePercent = result ? `${confidencePercent}%` : "—";
  const safeRiskAngle = result ? `${riskAngle}deg` : "0deg";
  const safeConfidenceAngle = result ? `${confidenceAngle}deg` : "0deg";

  function setValue(name: string, value: string | number) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function setRangeValue(name: string, rawValue: string | number) {
    const config = sliderMeta[name as keyof typeof sliderMeta];
    if (!config) return;
    const nextValue = Number(rawValue);
    const clamped = Math.min(config.max, Math.max(config.min, Number.isFinite(nextValue) ? nextValue : config.min));
    setValue(name, clamped);
  }

  function openTips() {
    setActiveView("tips");
    setActiveNav("tips");
  }

  function openPrediction() {
    setActiveView("assessment");
    setActiveNav("prediction");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openHistory() {
    setActiveNav("history");
    setActiveView("history");
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setLoading(true); setError("");
    const payload = { ...values } as Record<string, string | number>;
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/predict`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!response.ok) throw new Error("Unable to run the evaluation. Please make sure the FastAPI service is running.");
      const prediction = await response.json() as Result;
      setResult(prediction);
      setHistory((previous) => [{
        id: Date.now(),
        createdAt: new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date()),
        riskLevel: prediction.riskLevel,
        riskPercent: Math.round((prediction.probabilities.High ?? 0) * 100),
      }, ...previous].slice(0, 8));
      setActiveView("assessment");
      setActiveNav("prediction");
    } catch (err) { setError(err instanceof Error ? err.message : "An unexpected error occurred."); } finally { setLoading(false); }
  }

  return <main className="app-shell">
    <header className="topbar"><div className="brand"><span className="logo">RSI</span><div><strong>Programmer RSI Risk Prediction</strong><small>From daily habits to early warning before chronic pain</small></div></div><nav>
      <button type="button" className={activeNav === "prediction" ? "active" : ""} onClick={openPrediction}>Prediction</button>
      <button type="button" className={activeNav === "history" ? "active" : ""} onClick={openHistory}>History</button>
      <button type="button" className={activeNav === "tips" ? "active" : ""} onClick={openTips}>Tips</button>
    </nav><button className="export" type="button" onClick={() => window.print()}>⇩ Export Report</button></header>
    {activeView === "history" && <section className="utility-panel panel"><div className="utility-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h1>Prediction History</h1><p>Your latest predictions from this browser session.</p></div><button type="button" onClick={openPrediction}>← Back to prediction</button></div>{history.length ? <div className="history-list">{history.map((item) => <article key={item.id}><span className={`history-badge ${item.riskLevel.toLowerCase()}`}>{item.riskLevel}</span><div><strong>{item.riskPercent}% High-risk probability</strong><small>{item.createdAt}</small></div></article>)}</div> : <div className="empty-utility"><b>◷</b><p>No predictions yet.</p><small>Run your first assessment to see it here.</small></div>}</section>}
    {activeView === "tips" && <section className="utility-panel panel"><div className="utility-heading"><div><span className="eyebrow">HEALTHY WORK HABITS</span><h1>RSI Prevention Tips</h1><p>Small routine changes help reduce repetitive-strain risk.</p></div><button type="button" onClick={openPrediction}>← Back to prediction</button></div><div className="tips-list"><article><b>01</b><div><h3>Move regularly</h3><p>Take a short break every 45–60 minutes and change posture.</p></div></article><article><b>02</b><div><h3>Set up your desk</h3><p>Keep the monitor near eye level and support your lower back.</p></div></article><article><b>03</b><div><h3>Protect your wrists</h3><p>Use a relaxed grip and keep wrists straight while typing.</p></div></article><article><b>04</b><div><h3>Prioritize recovery</h3><p>Sleep well, stretch gently, and do not ignore persistent pain.</p></div></article></div></section>}
    <div className={`dashboard ${result ? "has-result" : "before-result"} ${activeView !== "assessment" ? "screen-hidden" : ""}`}>
      <form className="panel habits" onSubmit={submit}>
        <div className="panel-heading"><div><h1>Enter Your Daily Habits</h1><p>Fill in your typical daily routine</p></div><span className="privacy">🔒 Your data is used only for risk prediction and is not stored on any server.</span></div>
        <label className="email-field"><span>Email for your result <small>(optional)</small></span><input type="email" value={String(values.email)} onChange={(e) => setValue("email", e.target.value)} placeholder="you@example.com" /></label>
        <div className="slider-grid">{sliders.map(([name, label, icon, min, max, unit]) => <label className="slider-card" key={name}>
          <div className="slider-header">
            <span>{icon} {label}</span>
            <input className="value-input" type="number" min={min} max={max} step={sliderMeta[name].step} value={Number(values[name])} onChange={(e) => setRangeValue(name, e.target.value)} />
          </div>
          <input type="range" min={min} max={max} step={sliderMeta[name].step} value={values[name]} onChange={(e) => setValue(name, Number(e.target.value))}/>
          <small>{min} <i>{unit}</i> {max}</small>
        </label>)}</div>
        <div className="pain"><span>Pain Level (Now)</span><div>{[[0,"🙂","None"],[3,"😐","Mild"],[6,"😣","Moderate"],[9,"😫","Severe"]].map(([value, emoji, label]) => <button type="button" key={String(value)} className={Number(values.painLevel) === value ? "selected" : ""} onClick={() => setValue("painLevel", Number(value))}><b>{emoji}</b>{label}</button>)}</div></div>
        <div className="choice-grid">{choices.map(([name, label, options]) => <fieldset key={name}><legend>{label}</legend><div className="option-row">{options.map(([value, text]) => <button type="button" key={value} className={values[name] === value ? "selected" : ""} onClick={() => setValue(name, value)}>{text}</button>)}</div></fieldset>)}</div>
        <button className="predict" disabled={loading}>{loading ? "Predicting..." : "Predict My Risk →"}</button>
      </form>
      <section className="panel report"><div className="panel-heading"><div><h2>Your Risk Result</h2><p>{result ? "Live update based on your values" : "Fill in your habits and press \"Predict My Risk\" to see your result here."}</p></div><span className="live">● Live</span></div>
        <div className="metric-grid"><article className={`risk-card ${riskBand.toLowerCase()}`}><small>YOUR RISK LEVEL</small><h2>{currentRiskLabel}</h2><div className="gauge"><svg className="risk-gauge-svg" viewBox="0 0 200 125" aria-label={`Risk score ${currentRiskPercent}`}><defs><linearGradient id="riskArc" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#40d49a"/><stop offset="40%" stopColor="#f7c453"/><stop offset="62%" stopColor="#ff9f4f"/><stop offset="100%" stopColor="#f35d47"/></linearGradient></defs><path className="gauge-base" d="M 18 105 A 82 82 0 0 1 182 105"/><path className="gauge-arc" d="M 18 105 A 82 82 0 0 1 182 105"/><g className="gauge-needle" style={{ transform: `rotate(${riskPercent * 1.8 - 90}deg)` }}><line x1="100" y1="105" x2="100" y2="39"/><circle cx="100" cy="105" r="4"/></g><text className="gauge-percent" x="100" y="84">{currentRiskPercent}</text><text className="gauge-caption" x="100" y="101">Risk Score</text></svg></div><p>{result ? `Model output: ${result.riskLevel} Risk (P(High) = ${currentRiskPercent}). Displayed as ${riskBand} using the confidence band.` : "Waiting for prediction"}</p></article>
          <article className="confidence"><small>CONFIDENCE</small><div className="ring" style={{ "--value": safeConfidenceAngle } as React.CSSProperties}><b>{currentConfidencePercent}</b></div><span>{currentConfidenceLabel}</span></article>
          <article className="body-card"><small>COMMON RSI-PRONE AREAS</small><div className="body-map" aria-label="Body hotspot map">
            <div className="body-silhouette">
              <div className="body-head" />
              <div className="body-neck" />
              <div className="body-trunk" />
              <div className="body-arm body-arm-left" />
              <div className="body-arm body-arm-right" />
              <div className="body-leg body-leg-left" />
              <div className="body-leg body-leg-right" />
              {bodyHotspots.map((spot) => <button type="button" key={spot.id} className={`body-hotspot ${activeArea === spot.label ? "active" : ""}`} style={{ top: spot.top, left: spot.left }} onMouseEnter={() => setActiveArea(spot.label)} onFocus={() => setActiveArea(spot.label)} onClick={() => setActiveArea(spot.label)} aria-label={spot.label} />)
              }
            </div>
          </div><p className="body-active-label">{activeArea}</p></article></div>
        <div id="tips-panel" className="insights"><article className="risk-factors"><h3>⚠ Risk Factors</h3><ul>{details.risks.map((item) => <li key={item}>{item}</li>)}</ul></article><article className="recommendations"><h3>✓ Recommendations</h3><ul>{details.tips.map((item) => <li key={item}>{item}</li>)}</ul></article></div>
        <div className="motivation">♥ Small changes today, more comfort tomorrow.<small>Prevention is the best way to protect your health.</small></div>
        {error && <p className="error">{error}</p>}{result?.emailStatus === "sent" && <p className="email-success">✓ Your result was sent to {values.email}</p>}{result?.emailStatus === "not_configured" && <p className="email-warning">Email delivery is not configured yet.</p>}{result?.emailStatus === "invalid_email" && <p className="email-warning">Please enter a valid email address.</p>}{result?.emailStatus === "failed" && <p className="email-warning">The email could not be sent. Please try again later.</p>}<p className="disclaimer">This tool is educational only and is not a medical diagnosis. The model classifies risk as Low or High only.</p>
      </section>
    </div>
  </main>;
}
