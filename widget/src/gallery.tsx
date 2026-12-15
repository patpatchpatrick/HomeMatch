import { useLayoutEffect, useRef, useState } from "react";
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
  const [view, setView] = useState<"auto" | "250" | "map">("auto");
  const [loading, setLoading] = useState(false);
  const origin = local ? location.origin : container.dataset.street;
  const reviewed = googleEmbed(h.streetPreview);
  const dynamic =
    h.streetTicket && origin && (local || origin.startsWith("https://"))
      ? origin + "/street/" + encodeURIComponent(h.propertyId) + "/" + encodeURIComponent(h.streetTicket)
      : null;
  const src = view === "auto" ? (reviewed ?? dynamic) : dynamic && dynamic + "?view=" + view;
  const frame = useRef<HTMLIFrameElement>(null);
  const [noPanorama, setNoPanorama] = useState(false);
  const showingMap = view === "map" || noPanorama;
  useLayoutEffect(() => {
    if (!open || !dynamic || src !== dynamic) return;
    function onPreview(event: MessageEvent) {
      if (
        event.origin === origin &&
        event.source === frame.current?.contentWindow &&
        event.data === "homematch:street-empty"
      )
        setNoPanorama(true);
    }
    window.addEventListener("message", onPreview);
    return () => window.removeEventListener("message", onPreview);
  }, [open, dynamic, src, origin]);

  function selectView(next: typeof view) {
    setLoading(true);
    setView(next);
  }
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
              setNoPanorama(false);
              setView("auto");
              setLoading(!open);
              setOpen(!open);
            }}
          >
            {open ? "Close preview" : "Explore Street View"}
          </button>
        ) : (
          <Link url={external}>Street View</Link>
        )}
        {!missing && <Maps home={h} />}
      </div>
      {open && src && (
        <div className="panorama">
          <div className="frame">
            {loading && <small role="status">Loading area preview…</small>}
            <iframe
              ref={frame}
              key={src}
              title={"Area preview in " + h.city}
              src={src}
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              onLoad={() => setLoading(false)}
            />
          </div>
          {dynamic && !noPanorama && (
            <div className="view-options">
              <button onClick={() => selectView(view === "map" ? "auto" : "map")}>
                {view === "map" ? "Street View" : "Satellite map"}
              </button>
              {view !== "map" && (
                <button onClick={() => selectView(view === "250" ? "auto" : "250")}>
                  {view === "250" ? "Nearest view" : "Try up to 250 m"}
                </button>
              )}
            </div>
          )}
          {!showingMap && <small>Street View shows nearby roads and may show a different home.</small>}
          <small>
            If imagery doesn’t load,{" "}
            <Link url={showingMap ? url + "map&zoom=18&center=" + point : external}>open in Google Maps</Link>
            .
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
