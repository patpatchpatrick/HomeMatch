import { useRef, useState } from "react";
import { isComparison, type Choice, type Tools, type View } from "./connection.js";

export function useSearchSession(tools: Tools, local: boolean, initial?: View) {
  const [result, setResult] = useState(isComparison(initial) ? undefined : initial);
  const [comparison, setComparison] = useState(isComparison(initial) ? initial : undefined);
  const [selected, setSelected] = useState<Choice[]>([]);
  const [compareError, setCompareError] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [editing, setEditing] = useState(local && !initial);
  const canRefine =
    !local &&
    result &&
    result.covered.length > 0 &&
    result.criteria.listingType === "sale" &&
    !result.criteria.unsupportedRequirements.length;
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const syncId = useRef(0);
  const [syncFailed, setSyncFailed] = useState(false);
  function sync(view: View, choices?: Choice[]) {
    const id = ++syncId.current;
    tools.context(view, choices).then(
      () => {
        if (id === syncId.current) setSyncFailed(false);
      },
      () => {
        if (id === syncId.current) setSyncFailed(true);
      },
    );
  }
  function select(next: Choice[]) {
    setSelected(next);
    setCompareError(false);
    if (result) sync(result, next);
  }
  async function compare() {
    if (!result || busy || comparing || selected.length < 2) return;
    setError(false);
    setComparing(true);
    setCompareError(false);
    try {
      const next = await tools.compare(
        selected.map((h) => h.propertyId),
        result.criteria,
      );
      setComparison(next);
      sync(next);
    } catch {
      setCompareError(true);
    } finally {
      setComparing(false);
    }
  }
  async function submit(args: Record<string, unknown>, paging = false) {
    if (comparing || busy) return;
    setCompareError(false);
    setBusy(true);
    setError(false);
    try {
      const next = await tools.query(args);
      setResult(next);
      setComparison(undefined);
      if (!paging) setSelected([]);
      sync(next, paging ? selected : []);
      setEditing(false);
      setRevision((r) => r + 1);
    } catch {
      setError(true);
      setEditing(true);
    } finally {
      setBusy(false);
    }
  }

  function back() {
    if (!comparison) return;
    if (!result) return void submit(comparison.criteria);
    setComparison(undefined);
    sync(result, selected);
  }
  return {
    result,
    comparison,
    selected,
    compareError,
    comparing,
    editing,
    setEditing,
    canRefine,
    revision,
    busy,
    error,
    setError,
    select,
    compare,
    submit,
    back,
    syncFailed,
  };
}
