import { useId } from "react";
import { definition, type Rule } from "../../src/search/fields.js";
import { Icon } from "./icon.js";
import {
  fitDisplay,
  actualFact,
  criterionText,
  preferenceSummary,
  type FitMode,
  type ResultHome,
} from "./presentation.js";
export function Outcome({ state, description }: { state: string; description?: string }) {
  const [icon, status] =
    state === "met"
      ? (["check", "Matched"] as const)
      : state === "unmet"
        ? (["close", "Missed"] as const)
        : state === "graded"
          ? (["star", "Scaled"] as const)
          : (["help", "Unknown"] as const);
  const label = description ? status + " · " + description : status;
  return (
    <span className={"outcome " + state} role="img" aria-label={label} title={label}>
      <Icon name={icon} />
    </span>
  );
}

export function Fit({ home: h, mode }: { home: ResultHome; mode: FitMode }) {
  const prefs = h.evidence.filter((e) => e.weight);
  const unknown = prefs.filter((e) => e.state === "unknown").length;
  const fit = fitDisplay(h.score, h.evidenceCoverage, mode);
  return (
    <div className={"fit " + fit.tone}>
      <span>
        {mode === "requirements" ? "Requirements met" : mode === "review" ? "For review" : "Preference fit"}
      </span>
      <strong>
        {fit.number === null ? (
          "—"
        ) : (
          <>
            {fit.number}
            <small>/100</small>
          </>
        )}
      </strong>
      <b>{fit.label}</b>
      {fit.number !== null && (
        <div className="meter" aria-hidden="true">
          <i style={{ width: mode === "requirements" ? "100%" : 100 * h.score! + "%" }} />
        </div>
      )}
      {fit.number !== null && unknown > 0 && (
        <small>
          {unknown} {unknown === 1 ? "preference" : "preferences"} unknown
        </small>
      )}
    </div>
  );
}

export function Breakdown({ home: h, preferences }: { home: ResultHome; preferences: Rule[] }) {
  const scoringId = useId();
  // The service keeps preference evidence in applied rule order, even for two
  // different targets on the same field in a conversational search.
  const prefs = h.evidence.filter((e) => e.weight > 0);
  if (!prefs.length) return null;
  const summary = preferenceSummary(prefs);
  const perfect = prefs.every((e) => e.state === "met");
  const distances = prefs.some((e) => definition(e.field).kind === "distance");
  return (
    <details className="breakdown">
      <summary>
        <span className={perfect ? "lead met" : "lead"}>{summary}</span>
        <span>Match breakdown</span>
      </summary>
      <ul className="checklist">
        {prefs.map((e, i) => {
          const rule = preferences[i];
          const { value, place } = actualFact(e, h.nearby);
          return (
            <li key={i}>
              <Outcome state={e.state} />
              <div>
                <b>{rule && rule.field === e.field ? criterionText(rule) : definition(e.field).label}</b>
                <small>
                  {e.weight === 3 ? "High" : e.weight === 2 ? "Medium" : "Low"} priority
                  {e.state === "graded" ? " · Scaled" : ""}
                </small>
              </div>
              <div className="actual">
                {value}
                {place && <small>{place}</small>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="scoring">
        {distances && <small>Distances are straight-line.</small>}
        <button type="button" popoverTarget={scoringId}>
          <Icon name="help" size={15} />
          How scoring works
        </button>
        <div className="score-info" id={scoringId} popover="auto">
          <div>
            <b>How scoring works</b>
            <button
              type="button"
              aria-label="Close scoring explanation"
              popoverTarget={scoringId}
              popoverTargetAction="hide"
            >
              <Icon name="close" />
            </button>
          </div>
          <p>
            Each preference counts once in the checklist. The score gives high, medium and low priorities 3, 2
            and 1 points each. Fit is the percentage of possible points earned.
          </p>
          {prefs.some((e) => e.state === "graded") && (
            <p>
              Higher EPA walkability earns a share of its points on a scale from 1 to 20. It has no pass or
              fail cutoff.
            </p>
          )}
          <p>
            Evidence covers {Math.round((h.evidenceCoverage ?? 0) * 100)}% of this home’s preference weight.
            Missing facts earn zero. At equal fit, Best match ranks confirmed misses lower.
          </p>
          <p>Must-haves filter the results. With only must-haves, a full match displays 100/100.</p>
        </div>
      </div>
    </details>
  );
}
