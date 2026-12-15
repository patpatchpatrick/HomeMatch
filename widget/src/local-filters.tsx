import { Icon } from "./icon.js";
import { useState, type FormEvent } from "react";
import type { Results } from "../../src/search/service.js";
import {
  definition,
  fieldNames,
  importanceLevels,
  maxRules,
  operators,
  type Field,
  type Operator,
  type Rule,
} from "../../src/search/fields.js";

function initial(field: Field, importance: Rule["importance"] = "required"): Rule {
  const spec = definition(field);
  return { field, operator: spec.operators[0]!, importance, value: spec.initial };
}
const defaults = [initial("price"), initial("bedrooms")];
const priorities = {
  required: "Must have",
  high: "Strong preference",
  medium: "Preference",
  low: "Nice to have",
};
function Condition({
  rule,
  available,
  update,
  remove,
}: {
  rule: Rule;
  available: Field[];
  update: (r: Rule) => void;
  remove: () => void;
}) {
  const spec = definition(rule.field);
  const reviewing = rule.operator === "unknown";
  const hidden = reviewing || rule.operator === "higher";
  function compare(operator: Operator) {
    const { field, importance } = rule;
    update(
      operator === "higher"
        ? { field, operator, importance: importance === "required" ? "high" : importance }
        : { ...rule, operator, value: rule.value ?? spec.initial },
    );
  }
  return (
    <div className="condition">
      <label>
        <span className="caption">Field</span>
        <select
          value={rule.field}
          onChange={(e) => update(initial(e.target.value as Field, rule.importance))}
        >
          {fieldNames
            .filter((field) => field === rule.field || available.includes(field))
            .map((field) => (
              <option key={field} value={field}>
                {definition(field).label}
              </option>
            ))}
        </select>
      </label>
      <label>
        <span className="caption">Comparison</span>
        <select value={rule.operator} onChange={(e) => compare(e.target.value as Operator)}>
          {reviewing && <option value="unknown">Unknown only</option>}
          {spec.operators.map((op) => (
            <option key={op} value={op}>
              {operators[op]}
            </option>
          ))}
        </select>
      </label>
      {hidden ? (
        <small>{reviewing ? "For review only" : "1–20 area index"}</small>
      ) : (
        <label>
          <span className="caption">Value{spec.unit ? " · " + spec.unit : ""}</span>
          {spec.kind === "boolean" ? (
            <select
              value={String(rule.value)}
              onChange={(e) => update({ ...rule, value: e.target.value === "true" })}
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          ) : spec.choices ? (
            <select value={String(rule.value)} onChange={(e) => update({ ...rule, value: e.target.value })}>
              {spec.choices.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          ) : (
            <div className="number">
              <input
                type="number"
                value={String(rule.value)}
                required
                min={spec.min}
                max={spec.max}
                step={spec.integer ? 1 : "any"}
                onChange={(e) => update({ ...rule, value: e.target.value })}
              />
              {spec.unit && <small aria-hidden="true">{spec.unit}</small>}
            </div>
          )}
        </label>
      )}
      <label>
        <span className="caption">Priority</span>
        <select
          disabled={reviewing}
          value={rule.importance}
          onChange={(e) => update({ ...rule, importance: e.target.value as Rule["importance"] })}
        >
          {importanceLevels
            .filter((level) => rule.operator !== "higher" || level !== "required")
            .map((level) => (
              <option key={level} value={level}>
                {priorities[level]}
              </option>
            ))}
        </select>
      </label>
      <button type="button" className="secondary" aria-label={"Remove " + spec.label} onClick={remove}>
        ×
      </button>
    </div>
  );
}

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
  const available = fieldNames.filter((field) => !rules.some((rule) => rule.field === field));
  const nextField = available.includes("pool") ? "pool" : available[0];
  const [market, setMarket] = useState(selected);
  const [sort, setSort] = useState(current?.sort ?? "relevance");
  const [invalid, setInvalid] = useState(false);
  const criteria = rules.map((r) => {
    const kind = definition(r.field).kind;
    return r.value !== undefined && r.value !== "" && (kind === "number" || kind === "distance")
      ? { ...r, value: Number(r.value) }
      : r;
  });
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
              disabled={!nextField || rules.length >= maxRules}
              onClick={() => nextField && setRules([...rules, initial(nextField, "high")])}
            >
              + Add criterion
            </button>
            <button className="primary" disabled={busy}>
              <Icon name="search" />
              {busy ? "Searching…" : "Search homes"}
            </button>
          </div>
          {rules.length > 0 && (
            <div className="columns" aria-hidden="true">
              <span>Field</span>
              <span>Comparison</span>
              <span>Value</span>
              <span>Priority</span>
            </div>
          )}
          {rules.map((rule, i) => (
            <Condition
              key={i}
              rule={rule}
              available={available}
              update={(next) => setRules(rules.map((r, j) => (i === j ? next : r)))}
              remove={() => {
                setInvalid(false);
                setRules(rules.filter((_, j) => i !== j));
              }}
            />
          ))}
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
