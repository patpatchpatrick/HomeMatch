import { useState } from "react";
import type { Destination } from "../../src/search/contracts.js";
import { Gallery, Street, Maps } from "./gallery.js";
import { fixtures, Link } from "./surface.js";
import { Icon } from "./icon.js";
import {
  date,
  fitDisplay,
  evidenceText,
  addressLines,
  type FitMode,
  type ResultHome,
} from "./presentation.js";

const places: Record<Destination, string> = {
  park: "Park",
  grocery: "Groceries",
  cafe: "Café",
  restaurant: "Restaurant",
  trailhead: "Trailhead",
};
const money = (n: number | null) =>
  n === null
    ? "Price unavailable"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function Facts({ home: h }: { home: ResultHome }) {
  const facts = h.record;
  return (
    <details>
      <summary>Property facts</summary>
      <dl>
        <dt>Year built</dt>
        <dd>{h.yearBuilt ?? "Unknown"}</dd>
        <dt>Lot size</dt>
        <dd>{h.lotSize == null ? "Unknown" : h.lotSize.toLocaleString() + " sq ft"}</dd>
        <dt>Monthly HOA</dt>
        <dd>{h.monthlyHoa === null ? "Unknown" : money(h.monthlyHoa)}</dd>
        {facts && (
          <>
            <dt>Pool</dt>
            <dd>
              {facts.pool === true
                ? (facts.poolType ?? "Reported") + ", access unknown"
                : facts.pool === false
                  ? "No"
                  : "Unknown"}
            </dd>
            {facts.patio && (
              <>
                <dt>Patio</dt>
                <dd>{facts.patio}</dd>
              </>
            )}
            {facts.heating && (
              <>
                <dt>Heating</dt>
                <dd>{facts.heating}</dd>
              </>
            )}
            {facts.roof && (
              <>
                <dt>Roof</dt>
                <dd>{facts.roof}</dd>
              </>
            )}
            {facts.rooms != null && (
              <>
                <dt>Room records</dt>
                <dd>{facts.rooms}</dd>
              </>
            )}
            <dt>Cooling</dt>
            <dd>
              {facts.coolingType ??
                (facts.cooling === true ? "Reported" : facts.cooling === false ? "No" : "Unknown")}
            </dd>
            <dt>Parking</dt>
            <dd>
              {facts.parkingType ?? "Unknown"}
              {facts.parkingSpaces != null &&
                " · " + facts.parkingSpaces + (facts.parkingSpaces === 1 ? " space" : " spaces")}
            </dd>
          </>
        )}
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

function Fit({ home: h, mode }: { home: ResultHome; mode: FitMode }) {
  const prefs = h.evidence.filter((e) => e.weight);
  const unknown = prefs.filter((e) => e.state === "unknown").length;
  const fit = fitDisplay(h.score, h.evidenceCoverage, mode);
  return (
    <div className={"fit " + fit.tone}>
      <span>
        {mode === "requirements" ? "Requirements met" : mode === "review" ? "For review" : "Preference fit"}
      </span>
      <strong>
        {fit.number === null ? (
          "—"
        ) : (
          <>
            {fit.number}
            <small>/100</small>
          </>
        )}
      </strong>
      <b>{fit.label}</b>
      {fit.number !== null && (
        <div className="meter" aria-hidden="true">
          <i style={{ width: mode === "requirements" ? "100%" : 100 * h.score! + "%" }} />
        </div>
      )}
      {fit.number !== null && unknown > 0 && (
        <small>
          {unknown} {unknown === 1 ? "preference" : "preferences"} unknown
        </small>
      )}
    </div>
  );
}

function Breakdown({ home: h }: { home: ResultHome }) {
  const prefs = h.evidence.filter((e) => e.weight);
  const lead = prefs.reduce((best, e) => (!best || e.weight > best.weight ? e : best), prefs[0]);
  if (!lead) return null;
  const state = lead.state;
  return (
    <details className="breakdown">
      <summary>
        <span className={"lead " + state}>
          <Icon
            name={
              state === "unknown" ? "help" : state === "met" ? "check" : state === "unmet" ? "close" : "star"
            }
          />
          {evidenceText(lead)}
        </span>
        <span>Match breakdown</span>
      </summary>
      {prefs.map((e, i) => (
        <div className="reason" key={i}>
          <b className={e.state}>
            {e.state === "met"
              ? "Meets"
              : e.state === "unmet"
                ? "Misses"
                : e.state === "graded"
                  ? "Scaled"
                  : "Unknown"}{" "}
            · {e.weight === 3 ? "High" : e.weight === 2 ? "Medium" : "Low"} priority
          </b>
          <div>{e.explanation}</div>
        </div>
      ))}
      <small className="source">
        Evidence covers {Math.round((h.evidenceCoverage ?? 0) * 100)}% of preference weight. Low, medium and
        high count for 1, 2 and 3 points. Unknowns earn zero. Confirmed misses rank lower at equal fit.
        Requirements only filter results.
      </small>
    </details>
  );
}

function Around({ home: h }: { home: ResultHome }) {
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

export function HomeCard({ home: h, mode }: { home: ResultHome; mode: FitMode }) {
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
    <article>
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
        <div className="headline">
          <div>
            <h3>{money(h.price)}</h3>
            <div className="address">{street}</div>
            {city && <div>{city}</div>}
            <small>{h.propertyType}</small>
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
        <Breakdown home={h} />
        {h.evidence
          .filter((e) => !e.weight)
          .map((e, i) => (
            <div className="reason" key={i}>
              {e.explanation}
            </div>
          ))}
        <Around home={h} />
        <Facts home={h} />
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
