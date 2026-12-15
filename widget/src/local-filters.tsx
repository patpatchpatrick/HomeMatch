import { Icon } from "./icon.js";
import { useState, type FormEvent } from "react";
import type { Results } from "../../src/search/service.js";
import { type Rule } from "../../src/search/fields.js";
import { availableFields, initial, RuleRows, submittedRules } from "./rule-editor.js";

const defaults = [initial("price"), initial("bedrooms")];

// The browser preview replaces ChatGPT's natural-language input.
export function Filters({
  fixtures,
  applied,
  editing,
  submit,
  busy,
  current,
}: {
  fixtures: boolean;
  applied?: Rule[];
  editing: boolean;
  submit: QueryHandler;
  busy: boolean;
  current?: Results["criteria"];
}) {
  const active = current?.cities;
  const selected =
    active?.length === 1 ? active[0]!.city : active?.some((c) => c.city === "Tempe") ? "Mixed" : "Both";
  const [rules, setRules] = useState(applied ?? defaults);
  const available = availableFields(rules);
  const nextField = available.includes("pool") ? "pool" : available[0];
  const [market, setMarket] = useState(selected);
  const [sort, setSort] = useState(current?.sort ?? "relevance");
  const [invalid, setInvalid] = useState(false);
  const criteria = submittedRules(rules);
  const dirty =
    !!current &&
    (market !== selected || sort !== current.sort || JSON.stringify(criteria) !== JSON.stringify(applied));
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const city = market;
    const cities = (
      city === "Both" ? ["Phoenix", "Scottsdale"] : city === "Mixed" ? ["Scottsdale", "Tempe"] : [city]
    ).map((city) => ({
      city,
      state: city === "Austin" ? "TX" : "AZ",
    }));
    submit({
      cities,
      criteria,
      sort,
      withPropertyRecord: current?.withPropertyRecord,
      withStreetPreview: current?.withStreetPreview,
    });
  }
  return (
    <>
      <form
        id="builder"
        hidden={!editing}
        onSubmit={onSubmit}
        onInvalid={() => setInvalid(true)}
        onChange={(e) => setInvalid(invalid && !!e.currentTarget.querySelector(":invalid"))}
      >
        <fieldset disabled={busy}>
          <div className="controls">
            <label>
              Market
              <select name="city" value={market} onChange={(e) => setMarket(e.target.value)}>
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
              Sort
              <select name="sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                <option value="relevance">Best match</option>
                <option value="priceAsc">Price ↑</option>
                <option value="priceDesc">Price ↓</option>
              </select>
            </label>
            <button
              type="button"
              className="secondary"
              disabled={!nextField}
              onClick={() => nextField && setRules([...rules, initial(nextField, "high")])}
            >
              + Add criterion
            </button>
            <button className="primary" disabled={busy}>
              <Icon name="search" />
              {busy ? "Searching…" : "Search homes"}
            </button>
          </div>
          <RuleRows rules={rules} setRules={setRules} onRemove={() => setInvalid(false)} />
          {(current?.withPropertyRecord || current?.withStreetPreview) && (
            <small>
              Example restricted to {current.withPropertyRecord ? "property records" : "Street View previews"}
              .{" "}
              <button
                className="secondary"
                type="button"
                onClick={() =>
                  submit({
                    ...current,
                    withPropertyRecord: undefined,
                    withStreetPreview: undefined,
                    offset: 0,
                  })
                }
              >
                Clear restriction
              </button>
            </small>
          )}
        </fieldset>
      </form>
      {invalid && <p role="alert">Check the values in the search form before submitting.</p>}
      {dirty && !busy && (
        <p className="dirty" role="status">
          Unsaved changes · Results reflect the last search.
        </p>
      )}
      {!fixtures && (
        <div className="examples presets">
          <small>Try another search</small>
          <button
            disabled={busy}
            onClick={() =>
              submit({
                cities: [{ city: "Scottsdale", state: "AZ" }],
                criteria: [...defaults, initial("pool")],
              })
            }
          >
            Scottsdale · pool required
          </button>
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
