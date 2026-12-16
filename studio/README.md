# HomeMatch Content Studio

Open on the cover, run the [live Tempe demo](../docs/interview-demo.md) for 3–4 minutes, then advance through Approach and the technical walkthrough. The cover and eleven numbered sections have 55 checkpoints. The optional appendix has seven more. Manual checkpoints wait for the presenter. Sidebar times describe the silent export.

## Launch

From the repository root with Node 24 and npm, run

```sh
npm --prefix studio ci
npm --prefix studio start
```

Open [the controller](http://127.0.0.1:3210) in Chrome. The server also provides [a clean output](http://127.0.0.1:3210/output) for OBS. Keep the process running. Use Ctrl+C to stop. To use another port, set `STUDIO_PORT` before launch and copy the new output URL from the controller.

The studio bundles its font, graphics, two widget captures and selected code excerpts locally. After installation it needs no database, ChatGPT account, API credentials or internet connection for rehearsal. Production builds and Docker exclude the studio. A single presenter controls all views on this loopback server. A page that reconnects receives the current settled checkpoint. Restarting the process resets it.

## Record a take

1. In OBS, make a **Slides** scene with a [Browser Source](https://obsproject.com/kb/browser-source). Paste `http://127.0.0.1:3210/output`, set 1920 × 1080 and use 30 fps. Leave shutdown when hidden and refresh on activation off. Fit the source to the canvas. Keep the Chrome controller in front for keyboard input and notes. The recorded view contains only the artwork.
2. For a live demonstration, put ChatGPT in a dedicated Chrome window with HomeMatch selected in a fresh chat. Hide the sidebar and private information. Make a **ChatGPT** scene with [macOS Screen Capture](https://obsproject.com/kb/macos-screen-capture-source) in Window Capture mode for that window. If macOS asks, grant OBS screen recording permission. Set scene hotkeys that leave Space and the arrows free. One display works.
3. Add the same mic to both scenes or use a global mic. Record a short test switching both ways. Verify the mic, legibility, absence of studio controls and the selected ChatGPT window. Avoid capturing a whole desktop.
4. Reset the controller to **Cover**. Introduce HomeMatch, switch to ChatGPT for the live demo, then return to Slides. Press Advance five times, pausing for each Approach checkpoint. The next Advance enters **02 — System architecture**.
5. Advance through the technical walkthrough. Stop recording at **End of talk** with the URL visible. The next action opens **Appendix** for optional questions. Use the sidebar to skip directly to a chapter. Reset presentation returns to the cover.

For a single Chrome window, capture that window and use **Fullscreen** in the studio. Switch tabs to ChatGPT and back. Rehearse this on your Mac first since the tab bar, address bar or account UI can enter the recording. The dedicated output keeps notes and controls private.

## Controls

| Action | What happens |
| --- | --- |
| Space, → or Advance | Play one animation, settle and wait. Repeated keys during playback are ignored. |
| ← or Back | Seek to the previous settled checkpoint, including across scenes. |
| Replay | Rewind and play just the current animation. |
| Sidebar, Prev scene, Next scene | Jump to the first settled checkpoint of that scene. |
| Small segments below the preview | Seek directly to a checkpoint. Hover for its name. |
| Reset scene or Reset presentation | Return to the first checkpoint of this scene or the architecture overview. |
| Fullscreen, then Esc | Hide the controller while presenting and return without losing your place. |

The last frame stays visible. Completion appears in the controller only. The clean output follows commands from the controller over local server-sent events. It has no keyboard controls.

## Approach in 43 seconds

The controller keeps the full presenter notes as talking points. Reading them verbatim takes longer than the timed segment. Here is a shorter version for a recording. Pause at each Advance. The three labeled icons represent exploratory research tools and examples.

1. **Research · 9 seconds** — “I used Google, Zillow and ChatGPT to explore how people describe homes, from price and bedrooms to walkability.”
2. **Intent · 10 seconds** — “Someone working remotely might want a spare bedroom. I’d check that assumption and explain why a bedroom count can’t confirm an office.”
3. **Priorities · 10 seconds** — “In Tempe, the budget and three bedrooms are firm. A nearby park or fourth bedroom should move a home up the list.”
4. **Decisions · 8 seconds** — “I needed to support new feeds, separate requirements from preferences, explain matches and keep follow-ups inexpensive.”
5. **Architecture · 6 seconds** — “Those decisions shaped a TypeScript modular monolith. Here’s how the pieces work together.”

## What to explain

Use [the code tour](../docs/code-tour.md) to prepare. Show why search can run without spending listing quota. Trace the two providers, the home and offer relationships, and the bedroom rule before the ranking animation. Show how the same tools support conversation and widget actions. Close with testing, error handling, future decisions and the URLs. Verify repository access separately before sharing the closing slide.

For a faster walkthrough, jump from the module overview to **Follow one request**, show the provider mapping, the full ER diagram at **Save the park distance**, and **Named filters**. Keep the filter and reorder animation. Jump to the five tool list, response channels and React refinement. Finish with future work and the closing. The appendix has real code excerpts, synthetic test cases, failure states and the request budget race.

The four Tempe ranking examples were checked against the December 15, 2026 partial RentCast snapshot. The actual local widget captures use that snapshot in a test host with external media blocked. The comparison follows a hard park limit and a $700k ceiling. Scottsdale boundary and repeat-import examples use synthetic data. Repeat the signed-in flow separately after deployment.

### Field registry talking points

1. **Field definitions** shows selected declarations from [fields.ts](../src/search/fields.ts). The editor and validator share these types and comparisons.
2. **Named filters** shows all 15 shortcuts in [normalize.ts](../src/search/normalize.ts). Follow `minBedrooms` across the highlighted line. A value of 3 becomes a required check for at least three bedrooms. An explicit rule can give a different target a preference priority.
3. **From rules to fit** follows the [Tempe request](src/tempe-request.ts) through [SQL scoring](../src/search/query-builder.ts). Juniper meets the price and bedroom limits. The park earns three points. The fourth bedroom earns zero. Only the five possible preference points enter the denominator.

### Explaining Juniper’s score

The buyer cares more about a nearby park than an extra bedroom. The [sample tool call](src/tempe-request.ts) expresses those preferences as high and medium priority. HomeMatch gives them three and two possible points respectively. A low priority would be worth one point. Neither preference is low here. The buyer can change priorities in the widget.

Juniper qualifies at $486,000 with three bedrooms. The price cap and bedroom minimum earn no points. Meyer Park is 0.14 miles away, so the home earns three points. Its known bedroom count falls short of four, so it earns zero of the other two points. Three divided by five gives 60/100. Both facts are known. An unknown park distance would earn no park points and remain marked unknown.

The [slide SQL](src/tempe-page.sql) is a runnable, read-only version of this one search. The [query builder](../src/search/query-builder.ts) binds values, handles other criteria, counts matches and returns the requested page. PostgreSQL computes the score and resolves ties before pagination. The application fetches gallery links for that page.

### Explaining the MCP example

- The [tool description](../src/mcp/search.ts) tells ChatGPT to disclose measurable substitutes. The [schema](../src/search/schema.ts) allows `proxyFor: "office space"` on bedrooms. ChatGPT chooses whether to suggest a fourth bedroom for a buyer who needs three. The label explains the choice without adding points or verifying a dedicated office.
- Zod checks incoming values at runtime. The MCP SDK advertises the allowed inputs to the client. A bedroom count of 3.5 fails validation. [Output schemas](../src/mcp/widget-envelope.ts) also describe the structured fields the widget needs.
- Advance after **Three response channels** for the [actual local response excerpt](assets/tempe-response.json). It keeps selected fields from the first home, the complete text summary and that listing’s empty gallery. The listing ID connects them. The score is on a 0–1 scale. A value of 1 displays as 100/100. Keep signed media tickets and unreviewed payloads out of the studio.

### Testing Strategy and Error Handling

- **09 · Testing Strategy** takes 18 seconds. Build the pyramid, then advance to the count. UI checks include automated and manual work. Conversational search in ChatGPT is manual. The detailed price boundary test is in the appendix.
- **10 · Error Handling** takes 18 seconds. Start with the request, reveal the four responses, then advance to the takeaway. A failed index read gives [retry guidance](../src/mcp/tool-response.ts). The buyer or ChatGPT can try again. Retaining edits after a timeout is a future test on the next slide.
- Before recording, run `npm test` and `npm run test:db` from the repository root. The count is a snapshot. Update `verifiedTests` in [timeline.ts](src/timeline.ts) only after both suites pass. The counter and speaker notes share that value. Exclude studio tests and manual checks.

### How the request runs

1. **Validate.** The HTTP transport receives the MCP request. The SDK checks tool arguments with the registered [Zod schema](../src/search/schema.ts) before the handler calls the service. [SearchService.search](../src/search/service.ts) also parses its input so direct callers get the same checks. Invalid fields, conflicting limits and fractional bedrooms return a tool error before a search. ChatGPT can revise the arguments or clarify. A failed database read returns a sanitized retry message with a reference.
2. **Build SQL.** [buildSearchQuery](../src/search/query-builder.ts) assembles a query for the current rules. `gradeRules` turns each comparison into SQL. `eligibilityAndScore` produces expressions for required checks, weighted scores and tie-breaking. `selectPage` chooses the ordering and pagination. The [backend](../src/search/postgres.ts) sends the statement and bound values to PostgreSQL. A separate TypeScript module could own the scoring expressions if ranking grows. Keeping execution in SQL lets all eligible homes compete before a page is selected.
3. **Render.** In [connection.ts](../widget/src/connection.ts), `connectHost` receives the result from ChatGPT via `ontoolresult`. `unpack` validates the data and joins galleries by listing ID. [search.tsx](../widget/src/search.tsx) renders the controls and one card per returned home. [useSearchSession](../widget/src/use-search-session.ts) tracks the current page, selection and loading state. Details expand locally. Refining or comparing calls a tool and updates ChatGPT with the new context.
4. **Verify.** Use the testing section to distinguish checked behavior from proposed tests. The [code tour](../docs/code-tour.md) covers the fixtures. Natural-language tool choice needs separate live rehearsal.

### Database talking points

Follow a single change in the [schema](../src/db/schema/index.ts). An offer can change price while the physical home keeps its ID. The [page writer](../src/ingestion/save-page.ts) looks up the provider and its home ID in `property_sources`, then matches an offer separately by provider, listing type and listing ID. The repeat-import test updates four existing records and inserts zero. It proves a refresh can change a price without duplicating the home. It does not prove that two feeds describe the same address or preserve a price history.

| Question | Where the answer lives in PostgreSQL |
| --- | --- |
| Which places do we know about? | `amenities` holds map pins for parks, cafés and other places. During [place import](../src/ingestion/index-amenities.ts), PostGIS measures against the original shapes, including park boundaries. It saves the nearest place per category within two miles in `properties.features.nearby`. The [park filter](../src/search/field-expressions.ts) reads those miles. |
| How walkable is the area? | A [separate import](../src/ingestion/walkability.ts) saves the EPA index for the census block group in `properties.features.walkability`. Neither value is a walking route. |
| Which cities can we search? | `market_coverage` records each market’s home count, dataset status and last successful sync. [Coverage queries](../src/search/postgres.ts) use it to distinguish missing coverage from zero matches. |
| What happened during a refresh? | `ingestion_runs` records each [import](../src/ingestion/ingest.ts), its status, row counts and any sanitized error. One page can succeed even if a later page fails. |
| Can we fetch another page? | `provider_api_usage` counts attempts per provider and budget period. The [budget check](../src/ingestion/budget.ts) counts each call before sending it. Failures and retries use the budget. Buyer searches read saved data and use none. |

## Edits

- Edit speaker notes, animation frames and export seconds in [timeline.ts](src/timeline.ts). See [approach.tsx](src/approach.tsx) for the five opening steps, [testing.tsx](src/testing.tsx) for the pyramid and search outcomes, [architecture.tsx](src/architecture.tsx) for the diagrams, [story.tsx](src/story.tsx) for ranking, [technical.tsx](src/technical.tsx) for ingestion and MCP, [storage.tsx](src/storage.tsx) for table relationships and import tracking, [search-flow.tsx](src/search-flow.tsx) for fields and paging, [interaction.tsx](src/interaction.tsx) for React and [walkthrough.tsx](src/walkthrough.tsx) for the appendix. Restart the studio and refresh both views after changes.
- The [preparation script](scripts/prepare.mjs) reads selected lines from the repository on startup and export. Check the highlights after changing source files. Never include environment files, request logs, contact information or credentials.
- To refresh both widget screenshots, run `cd studio && DEMO_PORT=3100 node scripts/capture.mjs` from the root with the root dependencies installed, Chrome available and the local MCP server running against the Tempe and Austin indexes. The command overwrites `assets/result.png` and `assets/comparison.png`. It sends the [same JSON as the slide](src/tempe-request.ts) to the local index and blocks external browser requests. Check the crop, attribution and date after replacing the image.

## Verify and export

Run from `studio/` with Chrome installed for the browser rehearsal.

```sh
npm run typecheck
npm test
npm run rehearse
```

The rehearsal runs a separate local server on port 3211 and exercises the controller and clean output in Chrome. Set `STUDIO_STILLS` to a temporary directory to save a JPEG of every settled checkpoint during rehearsal. Verify the actual OBS scene switch and signed-in ChatGPT flow manually.

For a fixed 7:10 silent H.264 render at 1920 × 1080 and 30 fps, run `npm run export`. It writes `out/HomeMatch.mp4`. The render uses explicit holds and the local captures. The appendix, live ChatGPT demo, presenter pauses, mic input and external windows are excluded. A single frame or short range can be checked first. On a Mac with Chrome installed, supply the browser path to avoid a separate Chromium download.

```sh
npm run still -- --frame=135 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node scripts/prepare.mjs && npx --no-install remotion render src/render.tsx HomeMatch out/HomeMatch-Approach.mp4 --codec=h264 --frames=0-1499 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```
