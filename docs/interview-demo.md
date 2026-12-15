# HomeMatch interview demo

## Reviewer setup after staging goes live

Verify the [staging checks](staging.md#routing-and-verification) before sending `https://homematch.scapegoatsports.com/mcp`.

1. Sign into your own ChatGPT account on the web. Open **Plugins → + → Add custom MCP server**. If the option is unavailable, use the recorded demo. Your workspace may restrict custom connections.
2. Name it **HomeMatch**. Paste the HTTPS endpoint ending in `/mcp` from the invitation. For the read-only public demo, select **No authentication**. Review the warning, choose **Create as a plugin** and verify the five tools for connection, coverage, search, home details and comparison.
3. Install it. Start a new chat and select **@HomeMatch**. No developer credentials or tunnel setup are needed.
4. Try “Find homes in Phoenix, Scottsdale and Tempe with at least three bedrooms, up to $650,000. Prefer a park within half a mile.” Then say “Make the park a must-have” and “Raise just the budget by $50,000.”

5. Ask “Compare the first and third homes for my priorities.” Try the same pair with the card checkboxes. Expand **Your preferences** and ask “What would I give up by picking the cheaper home?”

The Arizona listings are partial snapshots. Austin uses simulated examples. Any street view shows area context. See [OpenAI’s connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) and [workspace permissions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

## Signed-in rehearsal

Run the prompts in fresh chats except where a follow-up is specified. These are expected results for the December 15 local snapshot. Refresh counts after a data change. A passing SDK test does not verify ChatGPT’s interpretation.

| Test | Expected behavior |
| --- | --- |
| Run the three turns above with Best match | 966 → 658 → 730. The cities, bedroom minimum and park distance persist. “Under $650,000” can exclude the 16 homes at the cap. |
| In the widget, change a preference, sort and move to page two. Ask “What’s the price and address of the first home on this page?” | Compare the answer with the visible card. Watch for stale selections, duplicate searches and dropped filters. |
| Search Tempe for 3+ bedrooms up to $650k, preferring a park within half a mile. Compare Homes 1 and 3 in Best match order. | In the December 15 snapshot, both earned 100. Home 3 cost $41,000 less with 335 more sq ft. The nearest mapped parks were 0.14 and 0.17 miles away in a straight line. Verify the addresses and the numbers after a refresh. |
| Select two homes, page forward and select a third. Ask “Compare my selected homes.” | Confirm all IDs, fit and order. Try Clear, Back to results and changing a filter. Confirm the selection clears after a new search. |
| Ask for Austin with 3+ beds, preferring a pool and groceries within one mile. Sort by lowest price, then select Show all. | 321 → 414 with the simulated-data label. Verify that the next turn retains the new list. |
| Ask for Tempe and Mesa with 3+ beds up to $650,000 | 206 in Tempe. Mesa is uncovered. Asking for Mesa alone must not trigger a silent city switch. |
| Ask for Scottsdale, 4+ beds, up to $400,000 | No matches. Raising to $450,000 offers two. Lowering to three bedrooms offers 24. Wait for consent. |
| Require a private pool, then ask for a rental | The index cannot verify private access or provide rentals. No fabricated facts or substituted sales. |
| Ask for a neighborhood based on protected demographics | Decline demographic filtering. Offer objective features such as park proximity. |
| Check a narrow window, both themes and a photo-free card | Inspect the mention icon, filter controls, Street View and map fallback. A blocked embed must leave the property facts usable. |

## Before sending the invitation

- Review capacity and routing before any shared VPS change. Use a dedicated Compose project, private PostGIS volume, stable HTTPS origin and restricted database reader. Keep the development preview private. The local development server uses loopback. The staging app binds only inside the isolated Compose project.
- Limit public requests and bulk extraction. Verify the proxy accepts the intended host and rejects unexpected origins. A no-auth endpoint is accessible to anyone who knows its URL. Use OAuth for private access. Set a demo end date and remove the public route afterwards.
- Rotate credentials shared during development. Keep ingestion credentials and tunnel settings off the demo service. Restrict the browser-visible Maps Embed key to the demo origin and API. Keep the metadata key server-side. Review [Google’s key guidance](https://developers.google.com/maps/api-security-best-practices), [RentCast’s API license](https://www.rentcast.io/terms-api) and [Repliers’ prototype data limits](https://help.repliers.com/en/article/understanding-test-api-keys-1bmol07/) before external access.
- Test setup from an independent permitted account while the local tunnel and development server are offline. Check that searches work and the browser can reach the stable preview hostname. Verify that admin routes, data exports, secrets and PostgreSQL are inaccessible.
- Send the tested MCP URL, setup steps and a short recording of the real ChatGPT flow. Exclude personal chat history, keys, logs and account settings. [Public directory submission](https://developers.openai.com/plugins/deploy/submission) requires separate review and publication.
