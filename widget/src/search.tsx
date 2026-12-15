import { useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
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
type Query = (args: Record<string, unknown>) => Promise<Results>;

function Filters({ submit, busy }: { submit: QueryHandler; busy: boolean }) {
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const city = form.get("city");
    const cities = (city === "Both" ? ["Phoenix", "Scottsdale"] : [city]).map((city) => ({
      city,
      state: "AZ",
    }));
    const priority = form.get("priority");
    const preferences =
      priority === "lot"
        ? [{ field: "lotSize", target: 8000, importance: "high" }]
        : priority === "office"
          ? [{ field: "bedrooms", target: Number(form.get("beds")) + 1, proxyFor: "office space" }]
          : [];
    const feature = form.get("feature");
    const walk = form.get("walk");
    const [destination, mode] = String(form.get("destination") ?? "").split("/");
    submit({
      cities,
      preferences,
      ...(walk === "prefer"
        ? { preferWalkability: "high" }
        : walk
          ? { minWalkabilityIndex: Number(walk) }
          : {}),
      ...(feature === "pool"
        ? { hasPool: true }
        : feature === "garage"
          ? { minGarageSpaces: 2 }
          : feature === "cooling"
            ? { hasCooling: true }
            : {}),
      ...(destination
        ? {
            nearby: [
              {
                category: destination,
                maxMiles: destination === "park" ? 0.5 : 1,
                importance: mode === "required" ? "required" : "high",
              },
            ],
          }
        : {}),
      minBedrooms: Number(form.get("beds")),
      ...(form.get("price") ? { maxPrice: Number(form.get("price")) } : {}),
      sort: form.get("sort"),
    });
  }
  return (
    <>
      <form onSubmit={onSubmit}>
        <label>
          Arizona market
          <select name="city">
            <option value="Both">Both cities</option>
            <option>Phoenix</option>
            <option>Scottsdale</option>
          </select>
        </label>
        <label>
          Max price ($)
          <input type="number" min="0" max="100000000" name="price" defaultValue="650000" placeholder="Any" />
        </label>
        <label>
          Min beds
          <input type="number" min="0" max="50" name="beds" defaultValue="3" required />
        </label>
        <label>
          Prefer
          <select name="priority">
            <option value="">No preference</option>
            <option value="lot">8,000+ sq ft lot</option>
            <option value="office">Extra bedroom</option>
          </select>
        </label>
        {!fixtures && (
          <label>
            Must have
            <select name="feature">
              <option value="">Any features</option>
              <option value="pool">Pool on record</option>
              <option value="garage">2+ garage spaces</option>
              <option value="cooling">Cooling</option>
            </select>
          </label>
        )}
        {!fixtures && (
          <label>
            Nearby places
            <select name="destination">
              <option value="">No preference</option>
              {["Prefer", "Require"].map((mode) => (
                <optgroup key={mode} label={mode}>
                  {Object.entries(places).map(([key, label]) => (
                    <option key={key} value={mode === "Require" ? key + "/required" : key}>
                      {mode} {label.toLowerCase()} · {key === "park" ? "½" : "1"} mi
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        {!fixtures && (
          <label>
            EPA walkability
            <select name="walk">
              <option value="">Any score</option>
              <option value="prefer">Prefer higher</option>
              <option value="12">Require 12+ of 20</option>
              <option value="15">Require 15+ of 20</option>
            </select>
          </label>
        )}
        <label>
          Sort
          <select name="sort">
            <option value="relevance">Best match</option>
            <option value="priceAsc">Price ↑</option>
            <option value="priceDesc">Price ↓</option>
          </select>
        </label>
        <button disabled={busy}>Search homes</button>
      </form>
      {!fixtures && (
        <div className="examples">
          <small>Try a separate search</small>
          <button
            disabled={busy}
            type="button"
            onClick={() =>
              submit({
                cities: [{ city: "Scottsdale", state: "AZ" }],
                withPropertyRecord: true,
                limit: 12,
                sort: "priceAsc",
              })
            }
          >
            Scottsdale property records
          </button>
          <button
            disabled={busy}
            type="button"
            onClick={() =>
              submit({
                cities: [
                  { city: "Phoenix", state: "AZ" },
                  { city: "Scottsdale", state: "AZ" },
                ],
                withStreetPreview: true,
              })
            }
          >
            Street View examples
          </button>
        </div>
      )}
    </>
  );
}
type QueryHandler = (args: Record<string, unknown>) => void;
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
  const src = googleEmbed(h.streetPreview);
  const point = encodeURIComponent(h.latitude + "," + h.longitude);
  const url = "https://www.google.com/maps/@?api=1&map_action=";
  return (
    <div className="street">
      {src && (
        <>
          <button aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Close Street View" : "Explore nearby street"}
          </button>
          {open && (
            <>
              <iframe
                ref={(el) => {
                  el?.scrollIntoView({ block: "nearest" });
                }}
                title={"Nearby road in " + h.city}
                src={src}
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
              <small>Google Street View · Nearby road. The camera may show another home.</small>
            </>
          )}
        </>
      )}
      <div>
        {!src && (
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
                {facts.pool === true ? "Reported, access unknown" : facts.pool === false ? "No" : "Unknown"}
              </dd>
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
              ? "RentCast property record · " + date(facts.observedAt)
              : "Pool, parking and cooling are unverified."}
          </small>
        )}
        <small className="source">
          {h.source === "rentcast" ? "RentCast" : h.source} · Imported {date(h.ingestedAt)}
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
              : "Local preview · Indexed sales only"}
          </small>
        )}
      </header>
      {local && <Filters submit={submit} busy={busy} />}
      <section aria-live="polite">
        {busy ? (
          <p>Searching the index…</p>
        ) : error ? (
          <p>Could not search. Check the local database and try again.</p>
        ) : result && c ? (
          <>
            <h2>{c.cities.map((m) => m.city).join(" & ")}</h2>
            <p>{result.message}</p>
            {c.nearby.length > 0 && (
              <p>
                <small>
                  <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link>
                </small>
              </p>
            )}
            <div className="chips">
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
            {result.covered.length > 0 && result.uncovered.length > 0 && (
              <p>No coverage for {result.uncovered.map((m) => m.city).join(", ")}.</p>
            )}
            {c.unsupportedPreferences.length > 0 && (
              <p>Could not rank by {c.unsupportedPreferences.join(", ")}.</p>
            )}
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
function unpack(result: { isError?: unknown; structuredContent?: unknown }) {
  if (result.isError || !result.structuredContent) throw new Error("Search failed");
  return result.structuredContent as Results;
}
async function start() {
  if (local) {
    const client = new Client({ name: "homematch-preview", version: "0.1.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", location.href)));
    const query: Query = async (args) =>
      unpack(await client.callTool({ name: "search_homes", arguments: args }));
    const initial = fixtures
      ? undefined
      : await query({
          cities: ["Phoenix", "Scottsdale"].map((city) => ({ city, state: "AZ" })),
          minBedrooms: 3,
          maxPrice: 650000,
        });
    show(query, initial);
  } else {
    const app = bridge!;
    const query: Query = async (args) =>
      unpack(await app.callServerTool({ name: "search_homes", arguments: args }));
    app.ontoolresult = (result) => {
      if (result.isError || !result.structuredContent) root.render(<p>Unable to show homes.</p>);
      else show(query, unpack(result));
    };
    show(query);
    await app.connect();
  }
}
start().catch(() => root.render(<p>Cannot connect to HomeMatch. Please reconnect.</p>));
