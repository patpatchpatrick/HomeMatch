import { App } from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "HomeMatch", version: "0.1.0" });
const status = document.querySelector("output")!;
app.ontoolresult = ({ structuredContent }) => {
  status.textContent = structuredContent && typeof structuredContent === "object"
    && "connected" in structuredContent && structuredContent.connected === true
    ? "Connected · Home search is not available yet."
    : "Connection could not be verified.";
};
app.connect().catch(() => {
  status.textContent = "Could not connect to the host.";
});
