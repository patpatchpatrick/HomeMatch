import "./prepare.mjs";
import { build } from "esbuild";
import { createServer } from "node:http";
import { cues } from "../src/timeline.ts";
const host = "127.0.0.1",
  port = Number(process.env.STUDIO_PORT || 3210);
const origin = "http://" + host + ":" + port;
const { outputFiles } = await build({
  entryPoints: ["src/main.tsx"],
  write: false,
  bundle: true,
  jsx: "automatic",
  minify: true,
  loader: { ".css": "text" },
  define: { "process.env.NODE_ENV": '"production"' },
});
const page = () =>
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HomeMatch · Content Studio</title><link rel="icon" href="data:,"><div id="root" data-cue="' +
  current +
  '"></div><script src="/studio.js"></script></html>';
const listeners = new Set();
let current = 0;
const event = (play = false) => "data: " + JSON.stringify({ index: current, play }) + "\n\n";
createServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.headers.host !== host + ":" + port) return res.writeHead(403).end();
  const route = req.method + " " + req.url;
  switch (route) {
    case "GET /":
    case "GET /output":
      return res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }).end(page());
    case "GET /studio.js":
      return res
        .writeHead(200, { "Content-Type": "application/javascript;charset=utf-8" })
        .end(outputFiles[0].contents);
    case "GET /events":
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(event());
      listeners.add(res);
      res.on("close", () => listeners.delete(res));
      return;
    default: {
      const match = /^POST \/cue\/(\d+)\/(play|hold)$/.exec(route);
      if (!match || !cues[Number(match[1])]) return res.writeHead(404).end();
      if (req.headers.origin !== origin) return res.writeHead(403).end();
      current = Number(match[1]);
      for (const listener of listeners) listener.write(event(match[2] === "play"));
      res.writeHead(204).end();
    }
  }
}).listen(port, host, () => console.log("Studio", origin, "\nOBS", origin + "/output"));
