import { useState, type FormEvent } from "react";
import {
  definition,
  importanceLevels,
  maxRules,
  type Importance,
  type Rule,
} from "../../src/search/fields.js";
import type { Criteria } from "../../src/search/contracts.js";
import { withRules } from "../../src/search/normalize.js";
import { criterionText, priorities } from "./presentation.js";

const filters = [
  ["price", "lte", "Max price ($)"],
  ["bedrooms", "gte", "Min beds"],
  ["bathrooms", "gte", "Min baths"],
  ["squareFootage", "gte", "Min living area (sq ft)"],
  ["propertyType", "eq", "Home type"],
] as const;

// Keep exact values, ranges, proxies and repeated fields intact. Only map
// a single unambiguous requirement to a simple editable input.
export function editableFilters(rules: Rule[]) {
  return filters.flatMap(([field, operator, label]) => {
    const existing = rules.filter((r) => r.field === field);
    const rule = existing[0];
    if (
      existing.length > 1 ||
      (rule && (rule.operator !== operator || rule.importance !== "required" || rule.proxyFor))
    )
      return [];
    return [{ field, operator, label, rule }];
  });
}

export function refine(current: Criteria, rules: Rule[], form: FormData) {
  const inputs = editableFilters(rules);
  const next: Rule[] = [];
  for (const [i, rule] of rules.entries()) {
    const input = inputs.find((f) => f.rule === rule);
    const raw = input && form.get(input.field);
    if (raw === "") continue;
    if (raw != null) {
      next.push({ ...rule, value: rule.field === "propertyType" ? String(raw) : Number(raw) });
    } else {
      const priority = form.get("priority-" + i) as Importance | null;
      next.push(priority ? { ...rule, importance: priority } : rule);
    }
  }
  for (const { field, operator, rule } of inputs) {
    const raw = form.get(field);
    if (rule || !raw) continue;
    const value = field === "propertyType" ? String(raw) : Number(raw);
    next.push({ field, operator, value, importance: "required" });
  }
  return { ...withRules(current, next), sort: (form.get("sort") ?? current.sort) as Criteria["sort"] };
}

export function Refinements({
  current,
  rules,
  busy,
  submit,
  cancel,
}: {
  current: Criteria;
  rules: Rule[];
  busy: boolean;
  submit: (args: Criteria) => void;
  cancel: () => void;
}) {
  const [tooMany, setTooMany] = useState(false);
  const inputs = editableFilters(rules);
  const prioritiesToEdit = rules.flatMap((rule, i) =>
    rule.proxyFor ||
    rule.operator === "unknown" ||
    rule.operator === "higher" ||
    inputs.some((f) => f.rule === rule)
      ? []
      : [{ rule, i }],
  );
  function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const next = refine(current, rules, new FormData(form));
    setTooMany(next.criteria.length > maxRules);
    if (next.criteria.length > maxRules) return;
    submit(next);
  }
  return (
    <form id="builder" onSubmit={apply}>
      <fieldset disabled={busy} aria-label="Search filters">
        <div className="refine-grid">
          {inputs.map(({ field, rule, label }) => {
            const spec = definition(field);
            const value = String(rule?.value ?? "");
            return (
              <label key={field}>
                {label}
                {spec.choices ? (
                  <select name={field} defaultValue={value}>
                    <option value="">Any</option>
                    {spec.choices.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    name={field}
                    defaultValue={value}
                    placeholder="Any"
                    min={spec.min}
                    max={spec.max}
                    step={spec.integer ? 1 : "any"}
                  />
                )}
              </label>
            );
          })}
          <label>
            Sort by
            <select name="sort" defaultValue={current.sort}>
              <option value="relevance">Best match</option>
              <option value="priceAsc">Lowest price</option>
              <option value="priceDesc">Highest price</option>
            </select>
          </label>
        </div>
        {prioritiesToEdit.length > 0 && (
          <div className="refine-grid priorities">
            {prioritiesToEdit.map(({ rule, i }) => (
              <label key={i}>
                {criterionText(rule)}
                <select name={"priority-" + i} defaultValue={rule.importance}>
                  {importanceLevels.map((p) => (
                    <option key={p} value={p}>
                      {priorities[p]}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {tooMany && <p role="alert">Choose up to {maxRules} criteria.</p>}
        <div className="refine-actions">
          <button type="button" onClick={cancel}>
            Cancel
          </button>
          <button type="submit" className="primary">
            {busy ? "Searching…" : "Apply changes"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
