import { review, type Site } from "./imagery-sample.js";

// Accept only the src from a Google Maps Share → Embed a map snippet.
export function googleEmbed(value: unknown) {
  if (typeof value !== "string" || !/^https:\/\/www\.google\.com\/maps\/embed\?pb=![\w.!%~-]+$/.test(value))
    return null;
  return value;
}

export function aerialUrl({ latitude, longitude }: Site) {
  // Request a 3:2 box in Web Mercator, about 240 m wide on the ground.
  const r = 6378137;
  const lat = (latitude * Math.PI) / 180;
  const x = (r * longitude * Math.PI) / 180;
  const y = r * Math.asinh(Math.tan(lat));
  const halfWidth = 120 / Math.cos(lat);
  const halfHeight = (halfWidth * 2) / 3;
  const url = new URL("https://azgeo.az.gov/arcgis/rest/services/imagery_map/NAIP2023Map/MapServer/export");
  url.search = new URLSearchParams({
    bbox: [x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight].map((n) => n.toFixed(2)).join(","),
    bboxSR: "3857",
    imageSR: "3857",
    size: "900,600",
    format: "jpg",
    f: "image",
  }).toString();
  return url.href;
}

export function comparison(site: Site, reviewed: boolean, google: unknown) {
  const label = `${site.city} ${site.sample}`;
  const observation = reviewed ? review.get(label) : undefined;
  const point = encodeURIComponent(`${site.latitude},${site.longitude}`);
  return {
    label,
    map: `https://www.google.com/maps/@?api=1&map_action=map&center=${point}&zoom=18`,
    google: reviewed ? googleEmbed(google) : null,
    aerial: aerialUrl(site),
    street: observation
      ? {
          date: observation[1],
          creator: observation[2],
          note: observation[3],
          embed: `https://www.mapillary.com/embed?map_style=Mapillary%20light&image_key=${observation[0]}&${observation[4] ?? "x=0.5&y=0.5"}&style=photo`,
        }
      : null,
    mapillary: observation
      ? `https://www.mapillary.com/app/?pKey=${observation[0]}`
      : `https://www.mapillary.com/app/?lat=${site.latitude}&lng=${site.longitude}&z=18`,
  };
}
