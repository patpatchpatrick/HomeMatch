import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Comparison } from "../../src/search/comparison.js";
import { definition, destinations, type Field } from "../../src/search/fields.js";
import {
  actualFact,
  addressLines,
  criterionText,
  date,
  fitDisplay,
  fitMode,
  priorities,
} from "./presentation.js";
import { fixtures, Link } from "./surface.js";
import { Icon } from "./icon.js";
import { Outcome } from "./fit-evidence.js";
import { money } from "./presentation.js";
import { CriteriaSummary } from "./criteria-summary.js";

type Home = Comparison["homes"][number];
type Props = { comparison: Comparison; back: () => void; busy: boolean; error: boolean };

function Thumbnail({ src }: { src?: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img src={src} alt="" onError={() => setFailed(true)} />
  ) : (
    <div className="compare-missing">
      <Icon name="off" />
      <small>Photo unavailable</small>
    </div>
  );
}

function Difference({ amount, price = false }: { amount: number | null; price?: boolean }) {
  if (!amount) return null;
  const value = Math.abs(amount);
  return (
    <small className="difference">
      {price ? money(value) : value.toLocaleString("en-US") + " sq ft"} {amount > 0 ? "more" : "less"}
    </small>
  );
}

export function CompareHomes({ comparison, back, busy, error }: Props) {
  const { homes, appliedCriteria, priorityFields, disclosure } = comparison;
  const mode = fitMode(comparison);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  function row(label: ReactNode, render: (home: Home, index: number) => ReactNode, key?: string) {
    return (
      <div className="compare-row" key={key} role="row">
        <div role="rowheader">{label}</div>
        {homes.map((h, i) => (
          <div role="cell" key={h.propertyId}>
            {render(h, i) ?? <span className="muted">Unknown</span>}
          </div>
        ))}
      </div>
    );
  }
  function fact(h: Home, field: Field) {
    const evidence = h.evidence.find((e) => e.field === field);
    return evidence ? actualFact(evidence, h.nearby).value : null;
  }
  const columnNames = (
    <div className="compare-row column-names" role="row">
      <div role="columnheader" />
      {homes.map((h) => (
        <b key={h.propertyId} role="columnheader">
          Home {h.homeNumber}
        </b>
      ))}
    </div>
  );
  const hasPhotos = homes.some((h) => h.photos.length);
  const core: Field[] = ["price", "bedrooms", "bathrooms", "squareFootage"];
  const extra = priorityFields.filter((f) => !core.includes(f)).slice(0, 3);
  return (
    <section className={`comparison cols-${homes.length}`}>
      <div className="compare-title">
        <h2 ref={title} tabIndex={-1}>
          Compare homes
        </h2>
        <button disabled={busy} onClick={back}>
          {busy ? "Loading…" : "Back to results"}
        </button>
      </div>
      {error && <p role="alert">Can’t load the search. Try again.</p>}
      <small className={fixtures || disclosure ? "demo" : ""}>
        {fixtures
          ? "Synthetic examples · No real listings"
          : disclosure || "RentCast · Partial sales snapshot"}
      </small>
      {mode === "review" && <p className="notice">For review only. Required facts are unverified.</p>}
      <div className="compare-table" role="table" aria-label="Home comparison">
        <div className="compare-row compare-head" role="row">
          <div role="columnheader" className="compare-criteria">
            <b>Your search</b>
            {appliedCriteria.slice(0, 3).map((rule, i) => (
              <span key={i}>
                {criterionText(rule)}
                <small>{priorities[rule.importance]}</small>
              </span>
            ))}
            {!appliedCriteria.length && (
              <span>{comparison.criteria.cities.map((c) => c.city).join(", ")}</span>
            )}
            {appliedCriteria.length > 3 && <small>+{appliedCriteria.length - 3} more</small>}
          </div>
          {homes.map((h) => {
            const fit = fitDisplay(h.score, h.evidenceCoverage, mode);
            const [street, city] = addressLines(h);
            return (
              <div key={h.propertyId} role="columnheader">
                <b>Home {h.homeNumber}</b>
                {hasPhotos && <Thumbnail src={h.photos[0]} />}
                <strong>{money(h.price)}</strong>
                <div>{street}</div>
                <small>{city}</small>
                <div className={"compare-fit " + fit.tone}>
                  <small>{mode === "preferences" ? "Preference fit" : "Search fit"}</small>
                  {fit.number != null && (
                    <b>
                      {fit.number}
                      <small>/100</small>
                    </b>
                  )}
                  <span>{fit.label}</span>
                </div>
              </div>
            );
          })}
        </div>
        {row("Price", (h) => (
          <>
            {money(h.price)}
            <Difference price amount={h.priceDifference} />
          </>
        ))}
        {row("Bedrooms", (h) => h.bedrooms)}
        {row("Bathrooms", (h) => h.bathrooms)}
        {row("Living area", (h) =>
          h.squareFootage == null ? null : (
            <>
              {h.squareFootage.toLocaleString("en-US")} sq ft
              <Difference amount={h.areaDifference} />
            </>
          ),
        )}
        {priorityFields.includes("price") &&
          row("Price per sq ft", (h) => (h.pricePerSqFt == null ? null : money(h.pricePerSqFt)))}
        {extra.map((field) => row(definition(field).label, (h) => fact(h, field), field))}
      </div>
      <small>Differences are relative to Home {homes[0]!.homeNumber}. Distances are straight-line.</small>
      {comparison.criteria.unsupportedPreferences.length > 0 && (
        <small>Some preferences couldn’t be scored. See Your preferences for details.</small>
      )}
      <div className="takeaway">
        <b>Key takeaway</b>
        <p>{comparison.takeaway}</p>
      </div>
      <details>
        <summary>Your preferences</summary>
        <CriteriaSummary result={comparison} showRules={false} />
        <div role="table" aria-label="Match checklist">
          {appliedCriteria.length > 0 && columnNames}
          {appliedCriteria.map((rule, i) =>
            row(
              <>
                {criterionText(rule)}
                <small>{priorities[rule.importance]}</small>
              </>,
              (h) => {
                const e = h.evidence[i]!;
                return (
                  <div className="check-value">
                    <Outcome state={e.state} />
                    {actualFact(e, h.nearby).value}
                  </div>
                );
              },
              String(i),
            ),
          )}
        </div>
        {!appliedCriteria.length && <small>No scored preferences in this search.</small>}
        {priorityFields.includes("pool") && <small>Pool access and privacy are unverified.</small>}
      </details>
      <details>
        <summary>Neighborhood</summary>
        <div role="table" aria-label="Around each home">
          {columnNames}
          {row("EPA walkability", (h) => (h.walkability ? h.walkability.score.toFixed(2) + " / 20" : null))}
          {destinations.map((d) =>
            row(
              definition(d).label,
              (h) => {
                const place = h.nearby[d];
                return place ? (
                  <>
                    {place.miles.toFixed(2)} mi<small>{place.name}</small>
                  </>
                ) : null;
              },
              d,
            ),
          )}
        </div>
        <small>
          <Link url="https://www.epa.gov/smartgrowth/smart-location-mapping#walkability">
            EPA National Walkability Index
          </Link>{" "}
          · Census block group. Nearby coverage is partial. Routes and access are unverified.
        </small>
      </details>
      <details>
        <summary>Property facts</summary>
        <div role="table" aria-label="Property details">
          {columnNames}
          {row("Property type", (h) => h.propertyType)}
          {row("Year built", (h) => h.yearBuilt)}
          {row("Lot size", (h) => (h.lotSize == null ? null : h.lotSize.toLocaleString("en-US") + " sq ft"))}
          {row("Price per sq ft", (h) => (h.pricePerSqFt == null ? null : money(h.pricePerSqFt)))}
          {row("Monthly HOA", (h) => (h.monthlyHoa == null ? null : money(h.monthlyHoa)))}
          {row("Pool", (h) =>
            h.record?.pool == null
              ? null
              : h.record.pool
                ? (h.record.poolType ?? "Reported")
                : "No pool recorded",
          )}
          {row(
            "Cooling",
            (h) =>
              h.record?.coolingType ??
              (h.record?.cooling == null ? null : h.record.cooling ? "Reported" : "None recorded"),
          )}
          {row(
            "Parking",
            (h) =>
              h.record?.parkingType &&
              [h.record.parkingType, h.record.parkingSpaces].filter((v) => v != null).join(" · "),
          )}
          {row("Patio", (h) => h.record?.patio)}
          {row("Imported", (h) => date(h.ingestedAt))}
        </div>
        <small>
          Lot size includes the house. Yard fencing, pool access and dedicated office space are unverified.
        </small>
      </details>
      <small className="source">
        <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link> · Partial
        coverage. Availability may have changed.
      </small>
    </section>
  );
}
