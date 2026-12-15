import { useState } from "react";
import { App } from "@modelcontextprotocol/ext-apps";
import { Icon } from "./icon.js";

export const container = document.querySelector("main")!;
export const local = container.dataset.local === "true";
export const fixtures = container.dataset.fixtures === "true";
export const bridge = local ? null : new App({ name: "HomeMatch", version: "0.1.0" });
export function Link({ url, children }: { url: string; children: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={async (e) => {
          if (!bridge) return;
          e.preventDefault();
          try {
            setFailed(!!(await bridge.openLink({ url })).isError);
          } catch {
            setFailed(true);
          }
        }}
      >
        {children} <Icon name="external" size={14} />
      </a>
      {failed && <small role="alert"> Couldn't open the link. Copy its address to your browser.</small>}
    </>
  );
}
