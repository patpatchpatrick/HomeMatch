import { useState, type FormEvent } from "react";
import { definition, type Field, type Rule } from "../../src/search/fields.js";
import type { Criteria } from "../../src/search/contracts.js";
import { withRules } from "../../src/search/normalize.js";
import { availableFields, initial, RuleRows, submittedRules } from "./rule-editor.js";

export function refine(current: Criteria, draft: Rule[], sort: Criteria["sort"]) {
  return {
    ...withRules(current, submittedRules(draft)),
    sort,
    includeAllByPrice: sort === "relevance" ? undefined : current.includeAllByPrice,
  };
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
  const [draft, setDraft] = useState(rules);
  const [sort, setSort] = useState(current.sort);
  const available = availableFields(draft);

  function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submit(refine(current, draft, sort));
  }

  return (
    <form id="builder" className="refinements" onSubmit={apply}>
      <fieldset disabled={busy} aria-label="Search filters">
        <div className="refine-heading">
          <h4>Search filters</h4>
          <label>
            Sort by
            <select name="sort" value={sort} onChange={(e) => setSort(e.target.value as Criteria["sort"])}>
              <option value="relevance">Best match</option>
              <option value="priceAsc">Lowest price</option>
              <option value="priceDesc">Highest price</option>
            </select>
          </label>
        </div>
        <RuleRows rules={draft} setRules={setDraft} />
        <div className="refine-actions">
          <select
            aria-label="Add filter"
            value=""
            disabled={!available.length}
            onChange={(e) => {
              const field = e.target.value as Field;
              if (available.includes(field)) setDraft([...draft, initial(field, "medium")]);
            }}
          >
            <option disabled value="">
              {available.length ? "+ Add filter" : "All filters in use"}
            </option>
            {available.map((field) => (
              <option key={field} value={field}>
                {definition(field).label}
              </option>
            ))}
          </select>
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
