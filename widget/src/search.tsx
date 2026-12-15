import { useState } from "react";
import { Refinements } from "./refinements.js";
import { Filters } from "./local-filters.js";
import { createRoot } from "react-dom/client";
import { connectHost, connectLocal, type Query } from "./connection.js";
import type { Results } from "../../src/search/service.js";
import { definition } from "../../src/search/fields.js";
import { HomeCard } from "./card.js";
import { bridge, container, fixtures, local, Link } from "./surface.js";
import { CriteriaSummary } from "./criteria-summary.js";
import { date, fitMode } from "./presentation.js";
import { Icon } from "./icon.js";
import styles from "./styles.css";
import wordmark from "../assets/HomeMatch-logo.svg";

const style = document.createElement("style");
style.textContent = styles;
document.head.appendChild(style);
const root = createRoot(container);

const sorts = { relevance: "Best match", priceAsc: "Price ↑", priceDesc: "Price ↓" };

function ResultsTitle({ result }: { result: Results }) {
  const { criteria: c, total, covered, uncovered, status } = result;
  const matched = status === "matches";
  const hasRentCast = result.homes.some((h) => h.source === "rentcast");
  return (
    <>
      <div className="results-head">
        <h2>Homes in {(covered.length ? covered : c.cities).map((m) => m.city).join(" & ")}</h2>
        {matched && total !== null && (
          <span>
            {total.toLocaleString("en-US")}
            {result.disclosure ? " sample" : ""} {total === 1 ? "match" : "matches"}
          </span>
        )}
        {result.disclosure ? (
          <b className="demo">Simulated listings · Repliers</b>
        ) : !fixtures && hasRentCast ? (
          <small>RentCast · Partial sales snapshot</small>
        ) : null}
        {matched && <small className="sort-label">{sorts[c.sort]}</small>}
      </div>
      {!matched && <p className="notice">{result.message.slice(result.disclosure.length).trim()}</p>}
      {matched && uncovered.length > 0 && (
        <p className="notice">
          No coverage for {uncovered.map((m) => m.city + ", " + m.state).join(" / ")} in this dataset.
        </p>
      )}
    </>
  );
}

function PriceView({ result, submit }: { result: Results; submit: (args: Record<string, unknown>) => void }) {
  const { priceFit, criteria } = result;
  if (!priceFit || priceFit.positive === priceFit.eligible) return null;
  const all = criteria.includeAllByPrice;
  const graded = result.appliedCriteria.some((rule) => rule.operator === "higher");
  if (all && !priceFit.positive)
    return <p className="notice">No confirmed preference matches. Showing all eligible homes.</p>;
  return (
    <div className="price-view">
      {priceFit.positive > 0 && (
        <span>
          {all
            ? "All homes meeting your requirements"
            : graded
              ? "Positive preference fit only"
              : "At least one preference matched"}
        </span>
      )}
      <button type="button" onClick={() => submit({ ...criteria, includeAllByPrice: !all, offset: 0 })}>
        {all
          ? `Show ${priceFit.positive.toLocaleString("en-US")} with a positive fit`
          : priceFit.eligible === 1
            ? "Show home"
            : `Show all ${priceFit.eligible.toLocaleString("en-US")}`}
      </button>
    </div>
  );
}

function Coverage({ result }: { result: Results }) {
  if (!result.covered.length) return null;
  return (
    <details className="coverage">
      <summary>Data coverage &amp; sources</summary>
      {result.disclosure && <p>{result.disclosure}</p>}
      {result.covered.map((m) => (
        <p key={m.city + m.state}>
          <b>
            {m.city}, {m.state}
          </b>{" "}
          · {m.count.toLocaleString("en-US")} indexed · Last sync {date(m.syncedAt)}
        </p>
      ))}
      {result.status === "matches" && <p>{result.message.slice(result.disclosure.length).trim()}</p>}
      {result.appliedCriteria.some((r) => definition(r.field).kind === "distance") && (
        <p>
          <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link> · Distances
          to mapped points or park areas are straight-line. Routes and access are unverified.
        </p>
      )}
      {result.appliedCriteria.some((r) => r.field === "walkability") && (
        <p>
          <Link url="https://www.epa.gov/smartgrowth/smart-location-mapping#walkability">
            EPA National Walkability Index
          </Link>{" "}
          · Census block group measure.
        </p>
      )}
    </details>
  );
}

function Search({ query, initial }: { query: Query; initial?: Results }) {
  const [result, setResult] = useState(initial);
  const [editing, setEditing] = useState(local && !initial);
  const canRefine =
    !local &&
    result &&
    result.covered.length > 0 &&
    result.criteria.listingType === "sale" &&
    !result.criteria.unsupportedRequirements.length;
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function submit(args: Record<string, unknown>) {
    setBusy(true);
    setError(false);
    try {
      setResult(await query(args));
      setEditing(false);
      setRevision((r) => r + 1);
    } catch {
      setError(true);
      setEditing(true);
    } finally {
      setBusy(false);
    }
  }
  const c = result?.criteria;
  return (
    <>
      <header>
        {/* Only the bundled, trusted wordmark is inlined so its lettering can follow the theme. */}
        <h1 className="brand" dangerouslySetInnerHTML={{ __html: wordmark }} />
        {local || fixtures ? (
          <small>
            {fixtures ? "Synthetic examples · No real listings" : "Local preview · Partial coverage"}
          </small>
        ) : null}
        {(local || canRefine) && c && (
          <button
            className="edit"
            disabled={busy}
            aria-expanded={editing}
            aria-controls={local || editing ? "builder" : undefined}
            onClick={() => {
              if (
                local &&
                editing &&
                !(document.getElementById("builder") as HTMLFormElement).reportValidity()
              )
                return;
              if (!local && editing) setError(false);
              setEditing(!editing);
            }}
          >
            <Icon name="edit" />
            {local ? (editing ? "Hide search" : "Edit search") : editing ? "Close filters" : "Narrow search"}
          </button>
        )}
      </header>
      {local && (
        <Filters
          fixtures={fixtures}
          applied={result?.appliedCriteria}
          key={revision}
          editing={editing}
          submit={submit}
          busy={busy}
          current={c}
        />
      )}
      {canRefine && editing && (
        <Refinements
          current={result.criteria}
          rules={result.appliedCriteria}
          busy={busy}
          submit={submit}
          cancel={() => {
            setEditing(false);
            setError(false);
          }}
        />
      )}
      <section aria-live="polite">
        {error && (
          <p role="alert">
            Could not search. Check the connection and try again. Previous results are unchanged.
          </p>
        )}
        {busy ? (
          <p role="status">Searching the index…</p>
        ) : result && c ? (
          <>
            <ResultsTitle result={result} />
            <CriteriaSummary result={result} key={revision} />
            <PriceView result={result} submit={submit} />
            {(result.uncovered.length > 0 || result.status === "empty") && result.alternatives.length > 0 && (
              <div className="examples">
                {c.zipCode || c.radius ? (
                  <small>Choose a new ZIP or radius in chat before switching cities.</small>
                ) : (
                  <>
                    <b>Try these criteria in</b>
                    {result.alternatives.map(({ city, state, dataset }) => (
                      <button
                        key={city + state}
                        disabled={busy}
                        onClick={() => submit({ ...c, cities: [{ city, state }], dataset, offset: 0 })}
                      >
                        {city}, {state}
                        {dataset === "sample" ? " · sample" : ""}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
            {result.suggestions.length > 0 && (
              <div className="examples">
                {result.suggestions.map((s) => (
                  <button key={s.label} disabled={busy} onClick={() => submit(s.criteria)}>
                    {s.label}
                    {!s.review && ` · ${s.total} ${s.total === 1 ? "match" : "matches"}`}
                  </button>
                ))}
              </div>
            )}
            <Coverage result={result} key={revision} />
            <div className="grid">
              {result.homes.map((h) => (
                <HomeCard key={h.listingId} home={h} mode={fitMode(result)} rules={result.appliedCriteria} />
              ))}
            </div>
            {result.total !== null && result.total > 0 && result.homes.length > 0 && (
              <nav>
                <button
                  disabled={!c.offset}
                  onClick={() => submit({ ...c, offset: Math.max(0, c.offset - c.limit) })}
                >
                  Previous
                </button>
                {c.offset + 1}–{c.offset + result.homes.length} of {result.total}
                <button
                  disabled={c.offset + c.limit >= result.total}
                  onClick={() => submit({ ...c, offset: c.offset + c.limit })}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <p>{local ? "Choose your criteria to search the local index." : "Waiting for results…"}</p>
        )}
      </section>
    </>
  );
}
let sequence = 0;
function show(query: Query, initial?: Results) {
  root.render(<Search key={++sequence} query={query} initial={initial} />);
}
function unavailable() {
  root.render(<p>Cannot connect to HomeMatch. Please reconnect.</p>);
}
(bridge ? connectHost(bridge, show, unavailable) : connectLocal(show, fixtures)).catch(unavailable);
