import type { Rule } from "../../src/search/fields.js";
import { useState } from "react";
import { Gallery, Street, Maps } from "./gallery.js";
import { fixtures } from "./surface.js";
import { Icon } from "./icon.js";
import { money, addressLines, type FitMode, type ResultHome } from "./presentation.js";
import { Fit, Breakdown } from "./fit-evidence.js";
import { Facts, Around } from "./property-details.js";

export function HomeCard({
  home: h,
  mode,
  rules,
  selected,
  disabled,
  toggle,
}: {
  home: ResultHome;
  mode: FitMode;
  rules: Rule[];
  selected: boolean;
  disabled: boolean;
  toggle: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const missing = !h.photos.length || failed;
  const facts = h.record;
  const [street, city] = addressLines(h);
  const highlights = [
    facts?.pool === true ? "Pool reported" : null,
    facts?.parkingType
      ? facts.parkingType + (facts.parkingSpaces != null ? " · " + facts.parkingSpaces : "")
      : null,
    facts?.coolingType ?? (facts?.cooling ? "Cooling reported" : null),
  ].filter(Boolean);
  return (
    <article className={selected ? "chosen" : undefined}>
      <Gallery
        home={h}
        index={index}
        failed={failed}
        onFailure={() => setFailed(true)}
        move={(by) => {
          setFailed(false);
          setIndex((index + by + h.photos.length) % h.photos.length);
        }}
      />
      <div className="body">
        <div className="compare-choice">
          <b>Home {h.homeNumber}</b>
          <label>
            <input
              type="checkbox"
              aria-label={`Compare home ${h.homeNumber}`}
              checked={selected}
              disabled={disabled}
              onChange={toggle}
            />
            Compare
          </label>
        </div>
        <div className="headline">
          <div>
            <h3>{money(h.price)}</h3>
            <div className="address">{street}</div>
            {city && <div>{city}</div>}
            <small>
              {h.propertyType}
              {h.yearBuilt != null && ` · Built ${h.yearBuilt}`}
            </small>
          </div>
          <Fit home={h} mode={mode} />
        </div>
        <div className="stats">
          <span>
            <Icon name="bed" size={20} />
            {h.bedrooms ?? "Unknown"} {h.bedrooms === 1 ? "bed" : "beds"}
          </span>
          <span>
            <Icon name="bath" size={20} />
            {h.bathrooms ?? "Unknown"} {h.bathrooms === 1 ? "bath" : "baths"}
          </span>
          <span>
            <Icon name="area" size={19} />
            {h.squareFootage?.toLocaleString("en-US") ?? "Unknown"} sq ft
          </span>
        </div>
        {missing && !fixtures && <Street home={h} missing broken={failed} />}
        {highlights.length > 0 && (
          <div className="highlights">
            {highlights.map((item, i) => (
              <span key={i}>{item}</span>
            ))}
          </div>
        )}
        <Breakdown home={h} preferences={rules.filter((r) => r.importance !== "required")} />
        {h.evidence
          .filter((e) => !e.weight)
          .map((e, i) => (
            <div className="reason" key={i}>
              {e.explanation}
            </div>
          ))}
        <Facts home={h} rules={rules} />
        <Around home={h} />
        {!fixtures &&
          (missing ? (
            <div className="links">
              <Maps home={h} />
            </div>
          ) : (
            <Street home={h} missing={false} />
          ))}
      </div>
    </article>
  );
}
