import { definition, type Rule } from "../../src/search/fields.js";
import { useState, useId } from "react";
import type { Destination } from "../../src/search/contracts.js";
import { Gallery, Street, Maps } from "./gallery.js";
import { fixtures, Link } from "./surface.js";
import { Icon } from "./icon.js";
import {
  date,
  fitDisplay,
  actualFact,
  factOutcomes,
  criterionText,
  preferenceSummary,
  addressLines,
  type FitMode,
  type ResultHome,
} from "./presentation.js";

const places: Record<Destination, string> = {
  park: "Park",
  grocery: "Groceries",
  cafe: "Café",
  restaurant: "Restaurant",
  trailhead: "Trailhead",
};
export const money = (n: number | null) =>
  n === null
    ? "Price unavailable"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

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

function Facts({ home: h, rules }: { home: ResultHome; rules: Rule[] }) {
  const facts = h.record;
  function row(
    field: Rule["field"],
    value: string | number | null | undefined,
    always = false,
    label = definition(field).label,
  ) {
    const outcomes = factOutcomes(field, rules, h.evidence);
    if (!always && !outcomes.length) return null;
    return (
      <>
        <dt>
          {label}
          {outcomes.map(({ rule, state }, i) => {
            const text = criterionText(rule);
            return (
              <span key={i} className={outcomes.length > 1 ? "fact-target" : "fact-marker"}>
                <Outcome state={state} description={text} />
                {outcomes.length > 1 && <small>{text}</small>}
              </span>
            );
          })}
        </dt>
        <dd>{value ?? "Unknown"}</dd>
      </>
    );
  }
  return (
    <details className="property-details">
      <summary>
        <span>View property details</span>
        <span>Hide property details</span>
      </summary>
      <dl>
        {row("price", h.price == null ? null : money(h.price))}
        {row("propertyType", h.propertyType)}
        {row("bedrooms", h.bedrooms)}
        {row("bathrooms", h.bathrooms)}
        {row("squareFootage", h.squareFootage == null ? null : h.squareFootage.toLocaleString() + " sq ft")}
        {row("yearBuilt", h.yearBuilt, true)}
        {row("lotSize", h.lotSize == null ? null : h.lotSize.toLocaleString() + " sq ft", true)}
        {row("monthlyHoa", h.monthlyHoa == null ? null : money(h.monthlyHoa), true)}
        {row(
          "pool",
          facts?.pool === true
            ? (facts.poolType ?? "Reported") + ", access unknown"
            : facts?.pool === false
              ? "No"
              : null,
          !!facts,
        )}
        {row("patio", facts?.patio, !!facts?.patio)}
        {facts?.heating && (
          <>
            <dt>Heating</dt>
            <dd>{facts.heating}</dd>
          </>
        )}
        {facts?.roof && (
          <>
            <dt>Roof</dt>
            <dd>{facts.roof}</dd>
          </>
        )}
        {facts?.rooms != null && (
          <>
            <dt>Room records</dt>
            <dd>{facts.rooms}</dd>
          </>
        )}
        {row(
          "cooling",
          facts?.coolingType ??
            (facts?.cooling === true ? "Reported" : facts?.cooling === false ? "No" : null),
          !!facts,
        )}
        {row(
          "garageSpaces",
          facts
            ? (facts.parkingType ?? "Unknown") +
                (facts.parkingSpaces != null
                  ? " · " + facts.parkingSpaces + (facts.parkingSpaces === 1 ? " space" : " spaces")
                  : "")
            : null,
          !!facts,
          "Parking",
        )}
        {row("photos", h.photos.length ? "Available" : "None indexed")}
      </dl>
      {!fixtures && (
        <small className="source">
          {facts
            ? (h.sample ? "Repliers sample · " : "RentCast property record · ") + date(facts.observedAt)
            : "Pool, parking and cooling are unverified."}
        </small>
      )}
      <small className="source">
        {h.sample ? "Repliers sample" : h.source === "rentcast" ? "RentCast" : h.source} · Imported{" "}
        {date(h.ingestedAt)}
        {h.providerLastSeen && ` · Last seen by source ${date(h.providerLastSeen)}`}
      </small>
    </details>
  );
}

function Fit({ home: h, mode }: { home: ResultHome; mode: FitMode }) {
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

function Breakdown({ home: h, preferences }: { home: ResultHome; preferences: Rule[] }) {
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

function Around({ home: h }: { home: ResultHome }) {
  const nearby = Object.entries(h.nearby).sort((a, b) => a[1].miles - b[1].miles);
  const close = nearby.filter(([, p]) => p.miles <= 0.5);
  const index = h.walkability;
  if (fixtures && !nearby.length && !index) return null;
  return (
    <section className="around">
      <h4>
        <Icon name="pin" /> Around this home
      </h4>
      {index ? (
        <div className="area-index">
          <div className="index-number">
            {Number(index.score.toFixed(2))}
            <small>/20</small>
            <div className="meter" aria-hidden="true">
              <i style={{ width: index.score * 5 + "%" }} />
            </div>
          </div>
          <div>
            <b>EPA walkability</b> · {h.area.band}
            <small>Census block group</small>
          </div>
        </div>
      ) : (
        <small>Walkability unavailable</small>
      )}
      {nearby.length > 0 ? (
        <div className="localities">
          <div>
            {(close.length ? close : nearby.slice(0, 1)).map(([key]) => (
              <span key={key}>
                <Icon name={key as Destination} size={16} />
                {places[key as Destination]}
              </span>
            ))}
          </div>
          <small>
            {close.length
              ? "Within 0.5 mi"
              : "Closest mapped place · " + nearby[0]![1].miles.toFixed(2) + " mi"}{" "}
            · Straight-line distance
          </small>
        </div>
      ) : (
        <small>Nearby places unavailable</small>
      )}
      {(index || nearby.length > 0) && (
        <details>
          <summary>{nearby.length ? `Nearby places (${nearby.length})` : "About this index"}</summary>
          {nearby.map(([key, place]) => (
            <div className="place" key={key}>
              <Icon name={key as Destination} />
              <div>
                {place.name}
                <small>{places[key as Destination]}</small>
              </div>
              <b>{place.miles.toFixed(2)} mi</b>
            </div>
          ))}
          {nearby.length > 0 && (
            <small className="source">
              <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link> ·{" "}
              {[...new Set(nearby.map(([, p]) => date(p.asOf)))].join(" and ")}. Partial coverage.
              Straight-line distances to mapped points or park areas. Routes and access are unverified.
            </small>
          )}
          {index && (
            <small className="source">
              <Link url="https://www.epa.gov/smartgrowth/smart-location-mapping#walkability">
                EPA National Walkability Index
              </Link>{" "}
              · 2021 methodology, 2019 boundaries. Higher scores reflect area conditions associated with
              walking. Routes and access are unverified.
            </small>
          )}
        </details>
      )}
    </section>
  );
}

export function HomeCard({
  home: h,
  mode,
  rules,
  selected,
  disabled,
  toggle,
}: {
  home: ResultHome;
  mode: FitMode;
  rules: Rule[];
  selected: boolean;
  disabled: boolean;
  toggle: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const missing = !h.photos.length || failed;
  const facts = h.record;
  const [street, city] = addressLines(h);
  const highlights = [
    facts?.pool === true ? "Pool reported" : null,
    facts?.parkingType
      ? facts.parkingType + (facts.parkingSpaces != null ? " · " + facts.parkingSpaces : "")
      : null,
    facts?.coolingType ?? (facts?.cooling ? "Cooling reported" : null),
  ].filter(Boolean);
  return (
    <article className={selected ? "chosen" : undefined}>
      <Gallery
        home={h}
        index={index}
        failed={failed}
        onFailure={() => setFailed(true)}
        move={(by) => {
          setFailed(false);
          setIndex((index + by + h.photos.length) % h.photos.length);
        }}
      />
      <div className="body">
        <div className="compare-choice">
          <b>Home {h.homeNumber}</b>
          <label>
            <input
              type="checkbox"
              aria-label={`Compare home ${h.homeNumber}`}
              checked={selected}
              disabled={disabled}
              onChange={toggle}
            />
            Compare
          </label>
        </div>
        <div className="headline">
          <div>
            <h3>{money(h.price)}</h3>
            <div className="address">{street}</div>
            {city && <div>{city}</div>}
            <small>
              {h.propertyType}
              {h.yearBuilt != null && ` · Built ${h.yearBuilt}`}
            </small>
          </div>
          <Fit home={h} mode={mode} />
        </div>
        <div className="stats">
          <span>
            <Icon name="bed" size={20} />
            {h.bedrooms ?? "Unknown"} {h.bedrooms === 1 ? "bed" : "beds"}
          </span>
          <span>
            <Icon name="bath" size={20} />
            {h.bathrooms ?? "Unknown"} {h.bathrooms === 1 ? "bath" : "baths"}
          </span>
          <span>
            <Icon name="area" size={19} />
            {h.squareFootage?.toLocaleString("en-US") ?? "Unknown"} sq ft
          </span>
        </div>
        {missing && !fixtures && <Street home={h} missing broken={failed} />}
        {highlights.length > 0 && (
          <div className="highlights">
            {highlights.map((item, i) => (
              <span key={i}>{item}</span>
            ))}
          </div>
        )}
        <Breakdown home={h} preferences={rules.filter((r) => r.importance !== "required")} />
        {h.evidence
          .filter((e) => !e.weight)
          .map((e, i) => (
            <div className="reason" key={i}>
              {e.explanation}
            </div>
          ))}
        <Facts home={h} rules={rules} />
        <Around home={h} />
        {!fixtures &&
          (missing ? (
            <div className="links">
              <Maps home={h} />
            </div>
          ) : (
            <Street home={h} missing={false} />
          ))}
      </div>
    </article>
  );
}
