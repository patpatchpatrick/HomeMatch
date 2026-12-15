import type { ComponentProps } from "react";
import type { Field, Rule } from "../../src/search/fields.js";
import type { Results } from "../../src/search/service.js";
import { Icon } from "./icon.js";
import { criterionText } from "./presentation.js";

type IconName = ComponentProps<typeof Icon>["name"];
type Chip = { text: string; icon: IconName };
const icons: Partial<Record<Field, IconName>> = {
  price: "price",
  propertyType: "home",
  pool: "pool",
  bedrooms: "bed",
  bathrooms: "bath",
  lotSize: "area",
  squareFootage: "area",
  park: "park",
  trailhead: "trailhead",
  cafe: "cafe",
  restaurant: "restaurant",
  grocery: "grocery",
};

function Group({ label, chips }: { label: string; chips: Chip[] }) {
  if (!chips.length) return null;
  return (
    <div className="criteria-group" role="group" aria-label={label}>
      <strong>{label}</strong>
      <div className="chips">
        {chips.map(({ text, icon }, i) => (
          <span key={i}>
            <Icon name={icon} size={16} />
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}

function proxyNote(rule: Rule): Chip {
  switch (rule.proxyFor) {
    case "office space":
      return {
        icon: "office",
        text: "An extra bedroom could work as an office. We can’t confirm a dedicated workspace.",
      };
    case "yard space":
      return {
        icon: "fence",
        text: "Lot size includes the house. Usable yard space and fencing are unverified.",
      };
    case "less renovation":
      return {
        icon: "home",
        text: "A newer home may need fewer updates. Actual renovation needs are unverified.",
      };
    default:
      return { icon: "info", text: `We used this as a guide for ${rule.proxyFor}.` };
  }
}

function SearchNotes({ excluded, proxies }: { excluded: string[]; proxies: Rule[] }) {
  const count = excluded.length;
  if (!count && !proxies.length) return null;
  return (
    <details className="search-notes">
      <summary>
        <Icon name="info" />
        <span>
          {count ? (
            <>
              {count} {count === 1 ? "preference" : "preferences"} couldn’t be evaluated
              <small>{count === 1 ? "It isn’t" : "These aren’t"} included in your preference score.</small>
            </>
          ) : (
            "How we interpreted your search"
          )}
        </span>
      </summary>
      {count > 0 && (
        <ul className="unverified">
          {excluded.map((item, i) => (
            <li key={i}>
              <Icon name="help" size={15} />
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </li>
          ))}
        </ul>
      )}
      {proxies.length > 0 && (
        <div className="proxy-notes">
          {count > 0 && <b>How we interpreted your search</b>}
          {proxies.map((rule, i) => {
            const note = proxyNote(rule);
            return (
              <div key={i}>
                <Icon name={note.icon} size={17} />
                <p>
                  <b>{criterionText(rule)}</b> · {note.text}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </details>
  );
}

export function CriteriaSummary({
  result,
  showRules = true,
}: {
  result: Pick<Results, "criteria" | "appliedCriteria">;
  showRules?: boolean;
}) {
  const { criteria: c, appliedCriteria } = result;
  const required: Chip[] = [];
  const preferred: Chip[] = [];
  const review: Chip[] = [];
  if (c.zipCode) required.push({ icon: "pin", text: `ZIP ${c.zipCode}` });
  if (c.radius) required.push({ icon: "pin", text: `Within ${c.radius.miles} mi` });
  if (c.withPropertyRecord) required.push({ icon: "check", text: "With property records" });
  if (c.withStreetPreview) required.push({ icon: "pin", text: "With a nearby panorama" });
  for (const rule of showRules ? appliedCriteria : []) {
    const text = criterionText(rule);
    if (rule.operator === "unknown") review.push({ text, icon: "help" });
    else if (rule.importance === "required") required.push({ text, icon: icons[rule.field] ?? "check" });
    else preferred.push({ text, icon: icons[rule.field] ?? "star" });
  }
  return (
    <>
      <Group label="Must have" chips={required} />
      <Group label="Preferred" chips={preferred} />
      <Group label="For review" chips={review} />
      <SearchNotes excluded={c.unsupportedPreferences} proxies={appliedCriteria.filter((r) => r.proxyFor)} />
    </>
  );
}
