# HomeMatch Content Studio

A local Remotion presentation for the HiringCafe walkthrough. Seven scenes and 38 checkpoints cover the introduction, system architecture, enrichment, ranking, MCP, code and next steps. Show the product live in ChatGPT between the introduction and architecture. The scene times in the sidebar apply only to the optional silent export.

## Launch

From the repository root with Node 24 and npm, run

```sh
npm --prefix studio ci
npm --prefix studio start
```

Open [the controller](http://127.0.0.1:3210) in Chrome. The server also provides [a clean output](http://127.0.0.1:3210/output) for OBS. Keep the process running. Use Ctrl+C to stop. To use another port, set `STUDIO_PORT` before launch and copy the new output URL from the controller.

The studio bundles its font, graphics, one widget card and selected code excerpts locally. After installation it needs no database, ChatGPT account, API credentials or internet connection for rehearsal. Production builds and Docker exclude the studio. A single presenter controls all views on this loopback server. A page that reconnects receives the current settled checkpoint. Restarting the process resets it.

## Record a take

1. In OBS, make a **Slides** scene with a [Browser Source](https://obsproject.com/kb/browser-source). Paste `http://127.0.0.1:3210/output`, set 1920 × 1080 and use 30 fps. Leave shutdown when hidden and refresh on activation off. Fit the source to the canvas. Keep the Chrome controller in front for keyboard input and notes. The recorded view contains only the artwork.
2. For a live demonstration, put ChatGPT in a dedicated Chrome window with HomeMatch selected in a fresh chat. Hide the sidebar and private information. Make a **ChatGPT** scene with [macOS Screen Capture](https://obsproject.com/kb/macos-screen-capture-source) in Window Capture mode for that window. If macOS asks, grant OBS screen recording permission. Set scene hotkeys that leave Space and the arrows free. One display works.
3. Add the same mic to both scenes or use a global mic. Record a short test switching both ways. Verify the mic, legibility, absence of studio controls and the selected ChatGPT window. Avoid capturing a whole desktop.
4. Start on Introduction. Click **Replay** for the opening animation and advance to the tagline. Switch OBS to the ChatGPT window. Do your [live demo](../docs/interview-demo.md) there.
5. While ChatGPT is still on screen, focus the controller and press Space once. Check that the preview shows **A modular monolith in TypeScript**. Switch OBS back to Slides. Continue to **High-level flows**, then explain the PostgreSQL choice. To rehearse slides alone, just advance through the introduction.

For a single Chrome window, capture that window and use **Fullscreen** in the studio. Switch tabs to ChatGPT and back. Rehearse this on your Mac first since the tab bar, address bar or account UI can enter the recording. The dedicated output keeps notes and controls private.

## Controls

| Action | What happens |
| --- | --- |
| Space, → or Advance | Play one animation, settle and wait. Repeated keys during playback are ignored. |
| ← or Back | Seek to the previous settled checkpoint, including across scenes. |
| Replay | Rewind and play just the current animation. |
| Sidebar, Prev scene, Next scene | Jump to the first settled checkpoint of that scene. |
| Small segments below the preview | Seek directly to a checkpoint. Hover for its name. |
| Reset scene or Reset presentation | Return to the first checkpoint of this scene or the opening logo. |
| Fullscreen, then Esc | Hide the controller while presenting and return without losing your place. |

The last frame stays visible. Completion appears in the controller only. The clean output follows commands from the controller over local server-sent events. It has no keyboard controls.

## What to explain

Use the [code tour](../docs/code-tour.md) for the module map and concrete test cases. The architecture overview starts with two jobs, preparing the index and answering a search. The next diagram lists the five public tools and traces one search request and its response. Data enrichment shows how two providers represent bedrooms, then explains how import limits work. The code walkthrough pairs real field definitions with rule normalization and tests.

The Tempe ranking examples and the widget card in the MCP explanation use the December 15, 2026 partial RentCast snapshot. The Scottsdale examples in the testing section are synthetic records from the database suite. Rehearse the live search separately and describe the results actually returned.

## Edits

- Edit speaker notes, animation frames and export seconds in [timeline.ts](src/timeline.ts). See [architecture.tsx](src/architecture.tsx) for the diagrams, [story.tsx](src/story.tsx) for ranking, [technical.tsx](src/technical.tsx) for ingestion and MCP, and [walkthrough.tsx](src/walkthrough.tsx) for examples and tests. Restart the studio and refresh both views after changes.
- The [preparation script](scripts/prepare.mjs) reads selected lines from the repository on startup and export. Check the highlights after changing source files. Never include environment files, request logs, contact information or credentials.
- To refresh the widget card, run `cd studio && DEMO_PORT=3100 node scripts/capture.mjs` from the root with the root dependencies installed, Chrome available and the local MCP server running against the Tempe index. The command overwrites `assets/result.png`. It queries the local index and blocks external browser requests. Check the crop, attribution and date after replacing the image.

## Verify and export

Run from `studio/` with Chrome installed for the browser rehearsal.

```sh
npm run typecheck
npm test
npm run rehearse
```

The rehearsal runs a separate local server on port 3211 and exercises the controller and clean output in Chrome. Verify the actual OBS scene switch and signed-in ChatGPT flow manually.

For a fixed 4:23 silent H.264 render at 1920 × 1080 and 30 fps, run `npm run export`. It writes `out/HomeMatch.mp4`. The render uses explicit holds and the local card image. The live ChatGPT demo, presenter pauses, mic input and external windows are excluded. A single frame or short range can be checked first. On a Mac with Chrome installed, supply the browser path to avoid a separate Chromium download.

```sh
npm run still -- --frame=135 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node scripts/prepare.mjs && npx --no-install remotion render src/render.tsx HomeMatch out/sample.mp4 --codec=h264 --frames=0-44 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```
