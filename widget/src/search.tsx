import { useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import type { Results } from "../../src/search/service.js";
import styles from "./styles.css";

const style = document.createElement("style");
style.textContent = styles;
document.head.appendChild(style);
const container = document.querySelector("main")!;
const local = container.dataset.local === "true";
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
    submit({
      cities,
      preferences,
      minBedrooms: Number(form.get("beds")),
      ...(form.get("price") ? { maxPrice: Number(form.get("price")) } : {}),
      sort: form.get("sort"),
    });
  }
  return (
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
  );
}
type QueryHandler = (args: Record<string, unknown>) => void;
function HomeCard({ home: h }: { home: Results["homes"][number] }) {
  return (
    <article>
      <small>{h.propertyType}</small>
      <h3>{money(h.price)}</h3>
      <div>{h.address}</div>
      <p>
        <b>{h.bedrooms ?? "?"}</b> beds · <b>{h.bathrooms ?? "?"}</b> baths ·{" "}
        <b>{h.squareFootage?.toLocaleString() ?? "?"}</b> sq ft
      </p>
      {h.evidence.map((e, i) => (
        <div className="reason" key={i}>
          <b>{e.state}</b> · {e.explanation}
        </div>
      ))}
      <details>
        <summary>Property facts</summary>
        <p>
          Built {h.yearBuilt ?? "unknown"} · Lot {h.lotSize?.toLocaleString() ?? "unknown"} sq ft
          <br />
          Monthly HOA {h.monthlyHoa === null ? "unknown" : money(h.monthlyHoa)}
        </p>
        <small>
          {h.source} · Imported {date(h.ingestedAt)}
          {h.providerLastSeen && ` · Last seen by source ${date(h.providerLastSeen)}`}
        </small>
      </details>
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
            <div className="chips">
              {c.maxPrice !== undefined && <span>Up to {money(c.maxPrice)}</span>}
              {c.minBedrooms !== undefined && <span>{c.minBedrooms}+ beds</span>}
              {c.minBathrooms !== undefined && <span>{c.minBathrooms}+ baths</span>}
              {c.propertyType && <span>{c.propertyType}</span>}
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
    show(async (args) => unpack(await client.callTool({ name: "search_homes", arguments: args })));
  } else {
    const app = new App({ name: "HomeMatch", version: "0.1.0" });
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
