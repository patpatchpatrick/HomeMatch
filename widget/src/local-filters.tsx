import type { FormEvent } from "react";
import type { Results } from "../../src/search/service.js";
import type { Destination } from "../../src/search/contracts.js";

// The browser preview replaces ChatGPT's natural-language input with a small test form.
export function Filters({
  fixtures,
  places,
  submit,
  busy,
  current,
}: {
  fixtures: boolean;
  places: Record<Destination, string>;
  submit: QueryHandler;
  busy: boolean;
  current?: Results["criteria"];
}) {
  const active = current?.cities;
  const selected =
    active?.length === 1 ? active[0]!.city : active?.some((c) => c.city === "Tempe") ? "Mixed" : "Both";
  const dest = current?.nearby[0];
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const city = form.get("city");
    const cities = (
      city === "Both" ? ["Phoenix", "Scottsdale"] : city === "Mixed" ? ["Scottsdale", "Tempe"] : [city]
    ).map((city) => ({
      city,
      state: city === "Austin" ? "TX" : "AZ",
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
          Market
          <select name="city" defaultValue={selected}>
            <option value="Both">Both AZ cities</option>
            <option>Phoenix</option>
            <option>Scottsdale</option>
            {!fixtures && (
              <>
                <option value="Austin">Austin · sample</option>
                <option value="Tempe">Tempe</option>
                <option value="Mixed">Scottsdale + Tempe</option>
              </>
            )}
          </select>
        </label>
        <label>
          Max price ($)
          <input
            type="number"
            min="0"
            max="100000000"
            name="price"
            defaultValue={current ? (current.maxPrice ?? "") : 650000}
            placeholder="Any"
          />
        </label>
        <label>
          Min beds
          <input
            type="number"
            min="0"
            max="50"
            name="beds"
            defaultValue={current ? (current.minBedrooms ?? 0) : 3}
            required
          />
        </label>
        <label>
          Prefer
          <select
            name="priority"
            defaultValue={
              current?.preferences[0]?.field === "lotSize"
                ? "lot"
                : current?.preferences.length
                  ? "office"
                  : ""
            }
          >
            <option value="">No preference</option>
            <option value="lot">8,000+ sq ft lot</option>
            <option value="office">Extra bedroom</option>
          </select>
        </label>
        {!fixtures && (
          <label>
            Must have
            <select
              name="feature"
              defaultValue={
                current?.hasPool
                  ? "pool"
                  : current?.minGarageSpaces
                    ? "garage"
                    : current?.hasCooling
                      ? "cooling"
                      : ""
              }
            >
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
            <select
              name="destination"
              defaultValue={dest ? dest.category + (dest.importance === "required" ? "/required" : "") : ""}
            >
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
            <select
              name="walk"
              defaultValue={current?.preferWalkability ? "prefer" : (current?.minWalkabilityIndex ?? "")}
            >
              <option value="">Any score</option>
              <option value="prefer">Prefer higher</option>
              <option value="12">Require 12+ of 20</option>
              <option value="15">Require 15+ of 20</option>
            </select>
          </label>
        )}
        <label>
          Sort
          <select name="sort" defaultValue={current?.sort}>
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
            onClick={() =>
              submit({
                cities: [{ city: "Austin", state: "TX" }],
                dataset: "sample",
                minBedrooms: 3,
                maxPrice: 650000,
              })
            }
          >
            Austin · sample photos
          </button>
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
