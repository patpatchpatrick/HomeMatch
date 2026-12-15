import { priorities } from "./presentation.js";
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

export function initial(field: Field, importance: Rule["importance"] = "required"): Rule {
  const spec = definition(field);
  return { field, operator: spec.operators[0]!, importance, value: spec.initial };
}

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
    <div className="condition" role="group" aria-label={spec.label}>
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
        <select
          disabled={!reviewing && spec.operators.length === 1}
          value={rule.operator}
          onChange={(e) => compare(e.target.value as Operator)}
        >
          {reviewing && <option value="unknown">Unknown only</option>}
          {spec.operators.map((op) => (
            <option key={op} value={op}>
              {spec.kind === "distance" ? "Within" : operators[op]}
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
      {rule.proxyFor && (
        <small className="proxy-note">Used as a proxy for {rule.proxyFor}. This feature is unverified.</small>
      )}
    </div>
  );
}

export function availableFields(rules: Rule[]) {
  return rules.length >= maxRules
    ? []
    : fieldNames.filter((field) => !rules.some((rule) => rule.field === field));
}

// During edits number inputs can be temporarily blank. Submit only a validated form.
export function submittedRules(rules: Rule[]): Rule[] {
  return rules.map((r) => {
    const kind = definition(r.field).kind;
    return r.value !== undefined && r.value !== "" && (kind === "number" || kind === "distance")
      ? { ...r, value: Number(r.value) }
      : r;
  });
}

export function RuleRows({
  rules,
  setRules,
  onRemove,
}: {
  rules: Rule[];
  setRules: (next: Rule[]) => void;
  onRemove?: () => void;
}) {
  const available = availableFields(rules);
  return (
    <>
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
            onRemove?.();
            setRules(rules.filter((_, j) => i !== j));
          }}
        />
      ))}
    </>
  );
}
