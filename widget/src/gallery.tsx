import { useState } from "react";
import type { Results } from "../../src/search/service.js";

export function Gallery({ home }: { home: Results["homes"][number] }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const n = home.photos.length;
  if (!n)
    return (
      <div className="eyebrow">
        {home.sample ? "Repliers sample · " : ""}
        {home.city}, {home.state} · {home.zipCode}
      </div>
    );
  function move(step: number) {
    setFailed(false);
    setIndex((index + step + n) % n);
  }
  return (
    <figure className="gallery" aria-label={"Photos for " + home.address}>
      {failed ? (
        <span>Photo unavailable</span>
      ) : (
        <img
          key={index}
          src={home.photos[index]}
          alt={(home.sample ? "Sample home" : "Home") + " in " + home.city + ", photo " + (index + 1)}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      )}
      <figcaption>
        {home.sample && <span>Repliers sample</span>}
        <span aria-live="polite">
          {index + 1} / {n}
        </span>
      </figcaption>
      {n > 1 && (
        <>
          <button aria-label="Previous photo" onClick={() => move(-1)}>
            ‹
          </button>
          <button aria-label="Next photo" onClick={() => move(1)}>
            ›
          </button>
        </>
      )}
    </figure>
  );
}
