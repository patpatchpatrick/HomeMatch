import { useState } from "react";
import { Filters } from "./local-filters.js";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { connectHost, connectLocal, type Query } from "./connection.js";
import { Gallery } from "./gallery.js";
import type { Results } from "../../src/search/service.js";
import styles from "./styles.css";
import type { Destination } from "../../src/search/contracts.js";
import { googleEmbed } from "../../src/domain/street.js";

const style = document.createElement("style");
style.textContent = styles;
document.head.appendChild(style);
const container = document.querySelector("main")!;
const local = container.dataset.local === "true";
const fixtures = container.dataset.fixtures === "true";
const bridge = local ? null : new App({ name: "HomeMatch", version: "0.1.0" });
const places: Record<Destination, string> = {
  park: "Park",
  grocery: "Groceries",
  cafe: "Café",
  restaurant: "Restaurant",
  trailhead: "Trailhead",
};
const root = createRoot(container);
const money = (n: number | null) =>
  n === null
    ? "Price unavailable"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function Link({ url, children }: { url: string; children: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={async (e) => {
          if (!bridge) return;
          e.preventDefault();
          try {
            setFailed(!!(await bridge.openLink({ url })).isError);
          } catch {
            setFailed(true);
          }
        }}
      >
        {children}
      </a>
      {failed && <small role="alert"> Couldn't open the link. Copy its address to your browser.</small>}
    </>
  );
}
function Street({ home: h }: { home: Results["homes"][number] }) {
  const [open, setOpen] = useState(false);
  const [wider, setWider] = useState(false);
  const origin = container.dataset.street;
  const reviewed = googleEmbed(h.streetPreview);
  const fallback =
    !h.photos.length && origin && (local || origin.startsWith("https://"))
      ? origin + "/street/" + encodeURIComponent(h.propertyId)
      : null;
  const src = reviewed ?? fallback;
  const point = encodeURIComponent(h.latitude + "," + h.longitude);
  const url = "https://www.google.com/maps/@?api=1&map_action=";
  return (
    <div className="street">
      {src && (
        <>
          <button
            aria-expanded={open}
            onClick={() => {
              setWider(false);
              setOpen(!open);
            }}
          >
            {open ? "Close Street View" : reviewed ? "Explore nearby street" : "Try embedded Street View"}
          </button>
          {open && (
            <>
              <iframe
                ref={(el) => {
                  el?.scrollIntoView({ block: "nearest" });
                }}
                title={"Nearby road in " + h.city}
                src={!reviewed && wider ? src + "?radius=150" : src}
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
              <small>
                Google Street View · {reviewed ? "Nearby road" : `Search within ${wider ? 150 : 50} m`}. The
                camera may show another home.
              </small>
              {!reviewed && (
                <button onClick={() => setWider(!wider)}>
                  {wider ? "Return to 50 m" : "Try a wider area · 150 m"}
                </button>
              )}
            </>
          )}
        </>
      )}
      <div>
        {!reviewed && (
          <>
            <Link url={url + "pano&viewpoint=" + point}>Try Street View ↗</Link> ·{" "}
          </>
        )}
        <Link url={url + "map&zoom=18&center=" + point}>Google Maps ↗</Link>
      </div>
    </div>
  );
}
type ResultHome = Results["homes"][number];

function Around({ home: h }: { home: ResultHome }) {
  const nearby = Object.entries(h.nearby).sort((a, b) => a[1].miles - b[1].miles);
  const index = h.walkability;
  if (!index && !nearby.length)
    return fixtures ? null : <p className="missing">No area data for this home yet.</p>;
  return (
    <div className="around">
      <h4>
        <svg
          aria-hidden="true"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        Around this home
      </h4>
      {index && (
        <div className="area-index">
          <div className="index-number">
            {Number(index.score.toFixed(2))}
            <small> / 20</small>
          </div>
          <div>
            <b>EPA walkability</b>
            <small>{h.area.band} · Census block group</small>
          </div>
        </div>
      )}
      {h.area.summary && <p>{h.area.summary}</p>}
      <details>
        <summary>{nearby.length ? `Nearby places (${nearby.length})` : "About this index"}</summary>
        {nearby.map(([key, place]) => (
          <div className="place" key={key}>
            <div>
              <small>{places[key as Destination]}</small>
              {place.name}
            </div>
            <b>{place.miles.toFixed(2)} mi</b>
          </div>
        ))}
        {nearby.length > 0 && (
          <small className="source">
            <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link> ·{" "}
            {[...new Set(nearby.map(([, p]) => date(p.asOf)))].join(" and ")}. Partial coverage. Distances go
            straight to mapped points or park areas.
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
    </div>
  );
}

function Fit({ home: h }: { home: ResultHome }) {
  if (h.score === null) return null;
  const unknown = h.evidence.filter((e) => e.state === "unknown").length;
  return (
    <details className="fit">
      <summary>
        Preference fit <b>{Math.round(h.score * 100)} / 100</b>
        {unknown > 0 && ` · ${unknown} unknown`}
      </summary>
      <div className="meter" aria-hidden="true">
        <div style={{ width: `${h.score * 100}%` }} />
      </div>
      {h.evidence
        .filter((e) => e.weight > 0)
        .map((e, i) => (
          <div className="reason" key={i}>
            <b>
              {
                (
                  { met: "Meets", unmet: "Misses", graded: "Scaled", unknown: "Unknown" } as Record<
                    string,
                    string
                  >
                )[e.state]
              }{" "}
              · {e.weight === 3 ? "High" : e.weight === 2 ? "Medium" : "Low"}
            </b>
            <div>{e.explanation}</div>
          </div>
        ))}
      <small>
        Evidence covers {Math.round((h.evidenceCoverage ?? 0) * 100)}% of preference weight. Low, medium and
        high count for 1, 2 and 3 points. Unknowns earn zero. Requirements only filter results.
      </small>
    </details>
  );
}

function HomeCard({ home: h }: { home: ResultHome }) {
  const facts = h.record;
  return (
    <article>
      <Gallery home={h} />
      <div className="headline">
        <h3>{money(h.price)}</h3>
        <small>{h.propertyType}</small>
      </div>
      <div className="address">{h.address}</div>
      <div className="stats">
        <span>
          <b>{h.bedrooms ?? "?"}</b> beds
        </span>
        <span>
          <b>{h.bathrooms ?? "?"}</b> baths
        </span>
        <span>
          <b>{h.squareFootage?.toLocaleString() ?? "?"}</b> sq ft
        </span>
      </div>
      {facts && (
        <div className="highlights">
          {facts.pool === true && <span>Pool on record</span>}
          {facts.parkingType && (
            <span>
              {facts.parkingType}
              {facts.parkingSpaces != null &&
                ` · ${facts.parkingSpaces} ${facts.parkingSpaces === 1 ? "space" : "spaces"}`}
            </span>
          )}
          {facts.coolingType && <span>{facts.coolingType} cooling</span>}
        </div>
      )}
      <Fit home={h} />
      {h.evidence
        .filter((e) => !e.weight)
        .map((e, i) => (
          <div className="reason" key={i}>
            {e.explanation}
          </div>
        ))}
      <Around home={h} />
      <details>
        <summary>Property facts</summary>
        <dl>
          <dt>Year built</dt>
          <dd>{h.yearBuilt ?? "Unknown"}</dd>
          <dt>Lot size</dt>
          <dd>{h.lotSize == null ? "Unknown" : h.lotSize.toLocaleString() + " sq ft"}</dd>
          <dt>Monthly HOA</dt>
          <dd>{h.monthlyHoa === null ? "Unknown" : money(h.monthlyHoa)}</dd>
          {facts && (
            <>
              <dt>Pool</dt>
              <dd>
                {facts.pool === true
                  ? (facts.poolType ?? "Reported") + ", access unknown"
                  : facts.pool === false
                    ? "No"
                    : "Unknown"}
              </dd>
              {facts.patio && (
                <>
                  <dt>Patio</dt>
                  <dd>{facts.patio}</dd>
                </>
              )}
              {facts.heating && (
                <>
                  <dt>Heating</dt>
                  <dd>{facts.heating}</dd>
                </>
              )}
              {facts.roof && (
                <>
                  <dt>Roof</dt>
                  <dd>{facts.roof}</dd>
                </>
              )}
              {facts.rooms != null && (
                <>
                  <dt>Room records</dt>
                  <dd>{facts.rooms}</dd>
                </>
              )}
              <dt>Cooling</dt>
              <dd>
                {facts.coolingType ??
                  (facts.cooling === true ? "Reported" : facts.cooling === false ? "No" : "Unknown")}
              </dd>
              <dt>Parking</dt>
              <dd>
                {facts.parkingType ?? "Unknown"}
                {facts.parkingSpaces != null &&
                  " · " + facts.parkingSpaces + (facts.parkingSpaces === 1 ? " space" : " spaces")}
              </dd>
            </>
          )}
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
      {!fixtures && <Street home={h} />}
    </article>
  );
}

function Search({ query, initial }: { query: Query; initial?: Results }) {
  const [result, setResult] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function submit(args: Record<string, unknown>) {
    setBusy(true);
    setError(false);
    try {
      setResult(await query(args));
    } catch {
      setError(true);
      setResult(undefined);
    } finally {
      setBusy(false);
    }
  }
  const c = result?.criteria;
  return (
    <>
      <header>
        <strong>HomeMatch</strong>
        {(local || container.dataset.fixtures === "true") && (
          <small>
            {container.dataset.fixtures === "true"
              ? "Synthetic examples · No real listings"
              : "Local preview · Partial coverage"}
          </small>
        )}
      </header>
      {local && (
        <Filters
          fixtures={fixtures}
          places={places}
          key={JSON.stringify(c)}
          submit={submit}
          busy={busy}
          current={c}
        />
      )}
      <section aria-live="polite">
        {busy ? (
          <p>Searching the index…</p>
        ) : error ? (
          <p>Could not search. Check the local database and try again.</p>
        ) : result && c ? (
          <>
            <h2>{c.cities.map((m) => m.city).join(" & ")}</h2>
            {result.disclosure && <div className="demo">{result.disclosure}</div>}
            <p>{result.message.slice(result.disclosure.length).trim()}</p>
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
                    {s.label} · {s.total} {s.total === 1 ? "match" : "matches"}
                  </button>
                ))}
              </div>
            )}
            {c.nearby.length > 0 && (
              <p>
                <small>
                  <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link>
                </small>
              </p>
            )}
            <div className="chips">
              {c.zipCode && <span>ZIP {c.zipCode}</span>}
              {c.radius && <span>Within {c.radius.miles} mi</span>}
              {c.minPrice != null && <span>From {money(c.minPrice)}</span>}
              {c.minYearBuilt != null && <span>Built since {c.minYearBuilt}</span>}
              {c.maxYearBuilt != null && <span>Built by {c.maxYearBuilt}</span>}
              {c.minSquareFootage != null && <span>At least {c.minSquareFootage} sq ft</span>}
              {c.maxSquareFootage != null && <span>Up to {c.maxSquareFootage} sq ft</span>}
              {c.minLotSize != null && <span>Lot ≥ {c.minLotSize} sq ft</span>}
              {c.maxMonthlyHoa != null && <span>HOA ≤ {money(c.maxMonthlyHoa)}/mo</span>}
              {c.maxPrice !== undefined && <span>Up to {money(c.maxPrice)}</span>}
              {c.minBedrooms !== undefined && <span>{c.minBedrooms}+ beds</span>}
              {c.minBathrooms !== undefined && <span>{c.minBathrooms}+ baths</span>}
              {c.propertyType && <span>{c.propertyType}</span>}
              {c.withPropertyRecord && <span>With property records</span>}
              {c.withStreetPreview && <span>With a nearby panorama</span>}
              {c.hasPool !== undefined && <span>{c.hasPool ? "Pool on record" : "No pool on record"}</span>}
              {c.hasCooling !== undefined && <span>{c.hasCooling ? "Cooling" : "No cooling"}</span>}
              {c.minGarageSpaces && <span>{c.minGarageSpaces}+ garage spaces</span>}
              {c.minWalkabilityIndex !== undefined && (
                <span>EPA area index ≥ {c.minWalkabilityIndex}/20</span>
              )}
              {c.preferWalkability && <span>Prefer higher EPA index · {c.preferWalkability}</span>}
              {c.nearby.map((n, i) => (
                <span key={i}>
                  {n.importance === "required" ? "Require" : "Prefer"} {places[n.category]} ≤ {n.maxMiles} mi
                </span>
              ))}
              {c.preferences.map((p, i) => (
                <span key={i}>
                  Prefer{" "}
                  {
                    {
                      bedrooms: "beds",
                      lotSize: "lot sq ft",
                      squareFootage: "living sq ft",
                      bathrooms: "baths",
                      yearBuilt: "year built",
                    }[p.field]
                  }{" "}
                  ≥ {p.target.toLocaleString("en-US", { useGrouping: p.field !== "yearBuilt" })}
                </span>
              ))}
            </div>
            <div className="grid">
              {result.homes.map((h) => (
                <HomeCard key={h.listingId} home={h} />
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
