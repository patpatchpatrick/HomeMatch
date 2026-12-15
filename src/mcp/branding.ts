import { readFileSync } from "node:fs";

// PNG supports clients that skip SVG. Embedding it keeps discovery independent of the tunnel URL.
const mark = readFileSync(new URL("../../dist/widget/HomeMatch-icon.png", import.meta.url));
export const iconUrl = "data:image/png;base64," + mark.toString("base64");
export const brand = { icons: [{ src: iconUrl, mimeType: "image/png", sizes: ["64x64"] }] };
