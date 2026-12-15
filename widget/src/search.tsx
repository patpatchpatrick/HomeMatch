import { useState } from "react";
import { Filters } from "./local-filters.js";
import { createRoot } from "react-dom/client";
import { connectHost, connectLocal, type Query } from "./connection.js";
import type { Results } from "../../src/search/service.js";
import { definition } from "../../src/search/fields.js";
import { HomeCard } from "./card.js";
import { bridge, container, fixtures, local, Link } from "./surface.js";
import { date, criterionText, fitMode } from "./presentation.js";
import { Icon } from "./icon.js";
import styles from "./styles.css";

const style = document.createElement("style");
style.textContent = styles;
document.head.appendChild(style);
const root = createRoot(container);

function Search({ query, initial }: { query: Query; initial?: Results }) {
  const [result, setResult] = useState(initial);
  const [editing, setEditing] = useState(!initial);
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
        <div className="brand">
          <Icon name="home" size={30} />
          <h1>HomeMatch</h1>
        </div>
        {local || fixtures ? (
          <small>
            {fixtures ? "Synthetic examples · No real listings" : "Local preview · Partial coverage"}
          </small>
        ) : null}
        {local && c && (
          <button
            className="edit"
            disabled={busy}
            aria-expanded={editing}
            aria-controls="builder"
            onClick={() => {
              if (editing && !(document.getElementById("builder") as HTMLFormElement).reportValidity())
                return;
              setEditing(!editing);
            }}
          >
            <Icon name="edit" />
            {editing ? "Hide search" : "Edit search"}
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
      <section aria-live="polite">
        {busy ? (
          <p role="status">Searching the index…</p>
        ) : error ? (
          <p role="alert">Could not search. Check the connection and try again.</p>
        ) : result && c ? (
          <>
            <div className="results-head">
              <h2>
                Homes in {(result.covered.length ? result.covered : c.cities).map((m) => m.city).join(" & ")}
              </h2>
              {result.disclosure ? (
                <b className="demo">{result.disclosure}</b>
              ) : !fixtures &&
                result.covered.length > 0 &&
                result.homes.some((h) => h.source === "rentcast") ? (
                <small>RentCast · Partial sales snapshot</small>
              ) : null}
            </div>
            <p className="notice">{result.message.slice(result.disclosure.length).trim()}</p>
            <div className="chips">
              {c.zipCode && (
                <span>
                  <Icon name="check" />
                  ZIP {c.zipCode}
                </span>
              )}
              {c.radius && (
                <span>
                  <Icon name="check" />
                  Within {c.radius.miles} mi
                </span>
              )}
              {c.withPropertyRecord && (
                <span>
                  <Icon name="check" />
                  With property records
                </span>
              )}
              {c.withStreetPreview && (
                <span>
                  <Icon name="check" />
                  With a nearby panorama
                </span>
              )}
              {result.appliedCriteria
                .toSorted((a, b) => Number(b.importance === "required") - Number(a.importance === "required"))
                .map((rule, i) => {
                  const required = rule.importance === "required";
                  const review = rule.operator === "unknown";
                  return (
                    <span key={i} className={required ? "" : "preferred"}>
                      <Icon size={15} name={review ? "help" : required ? "check" : "star"} />
                      <span className="sr">
                        {review ? "For review" : required ? "Must have" : "Preferred"}{" "}
                      </span>
                      {criterionText(rule)}
                      {!required &&
                        " · " + rule.importance[0]!.toUpperCase() + rule.importance.slice(1) + " priority"}
                    </span>
                  );
                })}
            </div>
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
            {result.appliedCriteria.some((r) => definition(r.field).kind === "distance") && (
              <p>
                <small>
                  <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link>
                </small>
              </p>
            )}
            <div className="grid">
              {result.homes.map((h) => (
                <HomeCard key={h.listingId} home={h} mode={fitMode(result)} />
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
            <small>
              {result.covered
                .map((m) => `${m.city} · ${m.count} indexed · ${date(m.syncedAt)}`)
                .join("  /  ")}
            </small>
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
