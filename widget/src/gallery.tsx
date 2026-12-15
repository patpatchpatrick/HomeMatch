import { useState } from "react";
import { googleEmbed } from "../../src/domain/street.js";
import { container, Link, local } from "./surface.js";
import { Icon } from "./icon.js";
import type { ResultHome } from "./presentation.js";

export function Gallery({
  home,
  index,
  move,
  onFailure,
  failed,
}: {
  home: ResultHome;
  index: number;
  move: (by: number) => void;
  onFailure: () => void;
  failed: boolean;
}) {
  const n = home.photos.length;
  if (!n || (failed && n === 1)) return null;
  return (
    <figure className={"gallery" + (failed ? " failed" : "")} aria-label={"Photos for " + home.address}>
      {failed ? (
        <small>Photo unavailable</small>
      ) : (
        <img
          key={index}
          src={home.photos[index]}
          alt={`${home.sample ? "Simulated listing" : "Listing"} at ${home.address}, photo ${index + 1} of ${n}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={onFailure}
        />
      )}
      <figcaption>
        <span>{home.sample ? "Repliers sample" : "Listing photo"}</span>
        <span aria-live="polite">
          {index + 1} / {n}
        </span>
      </figcaption>
      {n > 1 && (
        <>
          <button aria-label="Previous photo" onClick={() => move(-1)}>
            <Icon name="previous" size={22} />
          </button>
          <button aria-label="Next photo" onClick={() => move(1)}>
            <Icon name="next" size={22} />
          </button>
        </>
      )}
    </figure>
  );
}

export function Street({
  home: h,
  missing,
  broken = false,
}: {
  home: ResultHome;
  missing: boolean;
  broken?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [wider, setWider] = useState(false);
  const [loading, setLoading] = useState(false);
  const origin = container.dataset.street;
  const reviewed = googleEmbed(h.streetPreview);
  const dynamic =
    missing && origin && (local || origin.startsWith("https://"))
      ? origin + "/street/" + encodeURIComponent(h.propertyId)
      : null;
  const src = reviewed ?? dynamic;
  const point = encodeURIComponent(h.latitude + "," + h.longitude);
  const url = "https://www.google.com/maps/@?api=1&map_action=";
  const external = url + "pano&viewpoint=" + point;
  return (
    <div className={missing ? "street missing" : "street links"}>
      <div className="street-actions">
        {missing && (
          <>
            <Icon name="off" size={22} />
            <div>
              <b>{broken ? "Listing photo unavailable" : "No listing photos available"}</b>
              <small>Explore the surrounding street.</small>
            </div>
          </>
        )}
        {src ? (
          <button
            aria-expanded={open}
            onClick={() => {
              setWider(false);
              setLoading(!open);
              setOpen(!open);
            }}
          >
            {open ? "Close Street View" : "Explore Street View"}
          </button>
        ) : (
          <Link url={external}>Street View</Link>
        )}
        {!missing && <Maps home={h} />}
      </div>
      {open && src && (
        <div className="panorama">
          <div className="frame">
            {loading && <small role="status">Loading Street View…</small>}
            <iframe
              key={String(wider)}
              title={"Nearby road in " + h.city}
              src={wider ? src + "?radius=150" : src}
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              onLoad={() => setLoading(false)}
            />
          </div>
          <small>
            Google Street View · {reviewed ? "Nearby road" : `Search within ${wider ? 150 : 50} m`}. Street
            View may show the surrounding area or another property.
          </small>
          {!reviewed && (
            <button
              onClick={() => {
                setLoading(true);
                setWider(!wider);
              }}
            >
              {wider ? "Return to 50 m" : "Try a wider area · 150 m"}
            </button>
          )}
          <small>
            If imagery doesn’t load, <Link url={external}>open Street View in Google Maps</Link>.
          </small>
        </div>
      )}
    </div>
  );
}

export function Maps({ home: h }: { home: ResultHome }) {
  return (
    <Link
      url={
        "https://www.google.com/maps/@?api=1&map_action=map&zoom=18&center=" +
        encodeURIComponent(h.latitude + "," + h.longitude)
      }
    >
      Google Maps
    </Link>
  );
}
