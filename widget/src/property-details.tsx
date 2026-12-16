import { definition, type Rule, type Destination } from "../../src/search/fields.js";
import { fixtures, Link } from "./surface.js";
import { Icon } from "./icon.js";
import { Outcome } from "./fit-evidence.js";
import { money, date, factOutcomes, criterionText, type ResultHome } from "./presentation.js";
const places: Record<Destination, string> = {
  park: "Park",
  grocery: "Groceries",
  cafe: "Café",
  restaurant: "Restaurant",
  trailhead: "Trailhead",
};
export function Facts({ home: h, rules }: { home: ResultHome; rules: Rule[] }) {
  const facts = h.record;
  function row(
    field: Rule["field"],
    value: string | number | null | undefined,
    always = false,
    label = definition(field).label,
  ) {
    const outcomes = factOutcomes(field, rules, h.evidence);
    if (!always && !outcomes.length) return null;
    return (
      <>
        <dt>
          {label}
          {outcomes.map(({ rule, state }, i) => {
            const text = criterionText(rule);
            return (
              <span key={i} className={outcomes.length > 1 ? "fact-target" : "fact-marker"}>
                <Outcome state={state} description={text} />
                {outcomes.length > 1 && <small>{text}</small>}
              </span>
            );
          })}
        </dt>
        <dd>{value ?? "Unknown"}</dd>
      </>
    );
  }
  return (
    <details className="property-details">
      <summary>
        <span>View property details</span>
        <span>Hide property details</span>
      </summary>
      <dl>
        {row("price", h.price == null ? null : money(h.price))}
        {row("propertyType", h.propertyType)}
        {row("bedrooms", h.bedrooms)}
        {row("bathrooms", h.bathrooms)}
        {row("squareFootage", h.squareFootage == null ? null : h.squareFootage.toLocaleString() + " sq ft")}
        {row("yearBuilt", h.yearBuilt, true)}
        {row("lotSize", h.lotSize == null ? null : h.lotSize.toLocaleString() + " sq ft", true)}
        {row("monthlyHoa", h.monthlyHoa == null ? null : money(h.monthlyHoa), true)}
        {row(
          "pool",
          facts?.pool === true
            ? (facts.poolType ?? "Reported") + ", access unknown"
            : facts?.pool === false
              ? "No"
              : null,
          !!facts,
        )}
        {row("patio", facts?.patio, !!facts?.patio)}
        {facts?.heating && (
          <>
            <dt>Heating</dt>
            <dd>{facts.heating}</dd>
          </>
        )}
        {facts?.roof && (
          <>
            <dt>Roof</dt>
            <dd>{facts.roof}</dd>
          </>
        )}
        {facts?.rooms != null && (
          <>
            <dt>Room records</dt>
            <dd>{facts.rooms}</dd>
          </>
        )}
        {row(
          "cooling",
          facts?.coolingType ??
            (facts?.cooling === true ? "Reported" : facts?.cooling === false ? "No" : null),
          !!facts,
        )}
        {row(
          "garageSpaces",
          facts
            ? (facts.parkingType ?? "Unknown") +
                (facts.parkingSpaces != null
                  ? " · " + facts.parkingSpaces + (facts.parkingSpaces === 1 ? " space" : " spaces")
                  : "")
            : null,
          !!facts,
          "Parking",
        )}
        {row("photos", h.photos.length ? "Available" : "None indexed")}
      </dl>
      {!fixtures && (
        <small className="source">
          {facts
            ? (h.sample ? "Repliers sample · " : "RentCast property record · ") + date(facts.observedAt)
            : "Pool, parking and cooling are unverified."}
        </small>
      )}
      <small className="source">
        {h.sample ? "Repliers sample" : h.source === "rentcast" ? "RentCast" : h.source} · Imported{" "}
        {date(h.ingestedAt)}
        {h.providerLastSeen && ` · Last seen by source ${date(h.providerLastSeen)}`}
      </small>
    </details>
  );
}

export function Around({ home: h }: { home: ResultHome }) {
  const nearby = Object.entries(h.nearby).sort((a, b) => a[1].miles - b[1].miles);
  const close = nearby.filter(([, p]) => p.miles <= 0.5);
  const index = h.walkability;
  if (fixtures && !nearby.length && !index) return null;
  return (
    <section className="around">
      <h4>
        <Icon name="pin" /> Around this home
      </h4>
      {index ? (
        <div className="area-index">
          <div className="index-number">
            {Number(index.score.toFixed(2))}
            <small>/20</small>
            <div className="meter" aria-hidden="true">
              <i style={{ width: index.score * 5 + "%" }} />
            </div>
          </div>
          <div>
            <b>EPA walkability</b> · {h.area.band}
            <small>Census block group</small>
          </div>
        </div>
      ) : (
        <small>Walkability unavailable</small>
      )}
      {nearby.length > 0 ? (
        <div className="localities">
          <div>
            {(close.length ? close : nearby.slice(0, 1)).map(([key]) => (
              <span key={key}>
                <Icon name={key as Destination} size={16} />
                {places[key as Destination]}
              </span>
            ))}
          </div>
          <small>
            {close.length
              ? "Within 0.5 mi"
              : "Closest mapped place · " + nearby[0]![1].miles.toFixed(2) + " mi"}{" "}
            · Straight-line distance
          </small>
        </div>
      ) : (
        <small>Nearby places unavailable</small>
      )}
      {(index || nearby.length > 0) && (
        <details>
          <summary>{nearby.length ? `Nearby places (${nearby.length})` : "About this index"}</summary>
          {nearby.map(([key, place]) => (
            <div className="place" key={key}>
              <Icon name={key as Destination} />
              <div>
                {place.name}
                <small>{places[key as Destination]}</small>
              </div>
              <b>{place.miles.toFixed(2)} mi</b>
            </div>
          ))}
          {nearby.length > 0 && (
            <small className="source">
              <Link url="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Link> ·{" "}
              {[...new Set(nearby.map(([, p]) => date(p.asOf)))].join(" and ")}. Partial coverage.
              Straight-line distances to mapped points or park areas. Routes and access are unverified.
            </small>
          )}
          {index && (
            <small className="source">
              <Link url="https://www.epa.gov/smartgrowth/smart-location-mapping#walkability">
                EPA National Walkability Index
              </Link>{" "}
              · 2021 methodology, 2019 boundaries. Higher scores reflect area conditions associated with
              walking. Routes and access are unverified.
            </small>
          )}
        </details>
      )}
    </section>
  );
}
