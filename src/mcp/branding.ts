import { readFileSync } from "node:fs";

// Embed the square mark so clients never need to reach a localhost asset URL.
const mark = readFileSync(new URL("../../dist/widget/HomeMatch-icon.svg", import.meta.url));
export const iconUrl = "data:image/svg+xml;base64," + mark.toString("base64");
export const brand = { icons: [{ src: iconUrl, mimeType: "image/svg+xml", sizes: ["any"] }] };
