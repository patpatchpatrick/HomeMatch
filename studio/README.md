# HomeMatch Content Studio

A local Remotion presentation for the HiringCafe walkthrough. Eight scenes cover the product, system architecture, ingestion, ranking, MCP, code and next steps. The 40 checkpoints wait for you. The scene times in the sidebar apply only to the optional silent export.

## Launch

From the repository root with Node 24 and npm, run

```sh
npm --prefix studio ci
npm --prefix studio start
```

Open [the controller](http://127.0.0.1:3210) in Chrome. The server also provides [a clean output](http://127.0.0.1:3210/output) for OBS. Keep the process running. Use Ctrl+C to stop. To use another port, set `STUDIO_PORT` before launch and copy the new output URL from the controller.

The studio bundles its font, graphics, widget captures and three selected code excerpts locally. After installation it needs no database, ChatGPT account, API credentials or internet connection for rehearsal. Production builds and Docker exclude the studio. A single presenter controls all views on this loopback server. A page that reconnects receives the current settled checkpoint. Restarting the process resets it.

## Record a take

1. In OBS, make a **Slides** scene with a [Browser Source](https://obsproject.com/kb/browser-source). Paste `http://127.0.0.1:3210/output`, set 1920 × 1080 and use 30 fps. Leave shutdown when hidden and refresh on activation off. Fit the source to the canvas. Keep the Chrome controller in front for keyboard input and notes. The recorded view contains only the artwork.
2. For a live demonstration, put ChatGPT in a dedicated Chrome window with HomeMatch selected in a fresh chat. Hide the sidebar and private information. Make a **ChatGPT** scene with [macOS Screen Capture](https://obsproject.com/kb/macos-screen-capture-source) in Window Capture mode for that window. If macOS asks, grant OBS screen recording permission. Set scene hotkeys that leave Space and the arrows free. One display works.
3. Add the same mic to both scenes or use a global mic. Record a short test switching both ways. Verify the mic, legibility, absence of studio controls and the selected ChatGPT window. Avoid capturing a whole desktop.
4. Start on Introduction. Click **Replay** for the opening animation. Advance to the tagline, then to the first question. At scene 2 use **Copy prompt**, switch OBS to ChatGPT and paste there. Open a home. Back in the controller, select checkpoint 4 for the refinement prompt and 5 for comparison. Use **Return from demo** before cutting back to Slides. Refocus the controller for Space.
5. For an offline take, stay on Slides throughout. Scene 2 steps through the actual HomeMatch widget rendered locally in a simulated host. These are cropped snapshots of indexed Tempe results, separate from a signed-in ChatGPT recording. You can also switch OBS to a Media Source containing your own recording for scene 2 and use the same return cue.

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

## Demo evidence and edits

The December 15, 2026 Tempe snapshot returned 206 eligible listings with three or more bedrooms up to $650k. A park within 0.5 straight-line miles carries high priority. A fourth bedroom adds a medium-priority office proxy in the second search. The first and third homes after that refinement differ by $35,100 and 279 sq ft. The [earlier demo](../docs/interview-demo.md) uses a different comparison. Real conversations can produce different criteria. Rehearse and describe the homes actually returned.

- Edit prompts, speaker notes, transition frame counts and export seconds in [timeline.ts](src/timeline.ts). Edit the scenes in [story.tsx](src/story.tsx) and [technical.tsx](src/technical.tsx). Restart the studio and reload both views after changes.
- The [preparation script](scripts/prepare.mjs) reads selected lines from three repository files on startup and export. Check line highlights after source changes. Never include environment files, request logs, contact information or credentials.
- To replace the four shots, swap the PNGs in `assets/` or run `cd studio && DEMO_PORT=3100 node scripts/capture.mjs` from the root with the root dependencies installed, Chrome available and the local MCP server already running against the Tempe index. This optional command overwrites the captures. It searches the local index and blocks external browser requests. Recheck the dates, crop bounds, ranking examples, metrics and presenter notes against the new results.

## Verify and export

Run from `studio/` with Chrome installed for the browser rehearsal.

```sh
npm run typecheck
npm test
npm run rehearse
```

The rehearsal runs a separate local server on port 3211 and exercises the controller and clean output in Chrome. Verify the actual OBS scene switch and signed-in ChatGPT flow manually.

For a fixed 5:20 silent H.264 render at 1920 × 1080 and 30 fps, run `npm run export`. It writes `out/HomeMatch.mp4`. The render uses explicit holds and the local screenshots. Presenter pauses, mic input and external windows are excluded. A single frame or short range can be checked first. On a Mac with Chrome installed, supply the browser path to avoid a separate Chromium download.

```sh
npm run still -- --frame=135 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node scripts/prepare.mjs && npx --no-install remotion render src/render.tsx HomeMatch out/sample.mp4 --codec=h264 --frames=0-44 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```
