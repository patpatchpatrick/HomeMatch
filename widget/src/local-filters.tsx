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
function Condition({ rule, update, remove }: { rule: Rule; update: (r: Rule) => void; remove: () => void }) {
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
        Field
        <select
          value={rule.field}
          onChange={(e) => update(initial(e.target.value as Field, rule.importance))}
        >
          {fieldNames.map((field) => (
            <option key={field} value={field}>
              {definition(field).label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Comparison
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
          Value{spec.unit ? " · " + spec.unit : ""}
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
            <input
              type="number"
              value={String(rule.value)}
              required
              min={spec.min}
              max={spec.max}
              step={spec.integer ? 1 : "any"}
              onChange={(e) => update({ ...rule, value: e.target.value })}
            />
          )}
        </label>
      )}
      <label>
        Priority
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
  submit,
  busy,
  current,
}: {
  fixtures: boolean;
  applied?: Rule[];
  submit: QueryHandler;
  busy: boolean;
  current?: Results["criteria"];
}) {
  const active = current?.cities;
  const selected =
    active?.length === 1 ? active[0]!.city : active?.some((c) => c.city === "Tempe") ? "Mixed" : "Both";
  const [rules, setRules] = useState(applied ?? defaults);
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
    const criteria = rules.map((r) => {
      const kind = definition(r.field).kind;
      return r.value !== undefined && (kind === "number" || kind === "distance")
        ? { ...r, value: Number(r.value) }
        : r;
    });
    submit({
      cities,
      criteria,
      sort: form.get("sort"),
      withPropertyRecord: current?.withPropertyRecord,
      withStreetPreview: current?.withStreetPreview,
    });
  }
  return (
    <>
      <form onSubmit={onSubmit}>
        <div className="controls">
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
            Sort
            <select name="sort" defaultValue={current?.sort}>
              <option value="relevance">Best match</option>
              <option value="priceAsc">Price ↑</option>
              <option value="priceDesc">Price ↓</option>
            </select>
          </label>
          <button
            type="button"
            className="secondary"
            disabled={rules.length >= maxRules}
            onClick={() =>
              setRules([
                ...rules,
                initial(
                  ["pool" as const, ...fieldNames].find((field) => !rules.some((r) => r.field === field)) ??
                    "price",
                  "high",
                ),
              ])
            }
          >
            + Add criterion
          </button>
          <button disabled={busy}>Search homes</button>
        </div>
        {rules.map((rule, i) => (
          <Condition
            key={i}
            rule={rule}
            update={(next) => setRules(rules.map((r, j) => (i === j ? next : r)))}
            remove={() => setRules(rules.filter((_, j) => i !== j))}
          />
        ))}
        {(current?.withPropertyRecord || current?.withStreetPreview) && (
          <small>
            Example restricted to {current.withPropertyRecord ? "property records" : "Street View previews"}.{" "}
            <button
              className="secondary"
              type="button"
              onClick={() =>
                submit({ ...current, withPropertyRecord: undefined, withStreetPreview: undefined, offset: 0 })
              }
            >
              Clear restriction
            </button>
          </small>
        )}
      </form>
      {!fixtures && (
        <div className="examples">
          <small>Try a separate search</small>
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
