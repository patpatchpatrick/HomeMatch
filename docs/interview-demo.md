# HomeMatch interview demo

## Reviewer setup

Verify the [staging checks](staging.md#routing-and-verification) before sending `https://homematch.scapegoatsports.com/mcp`.

Follow [the interviewer setup](../README.md#try-homematch-in-chatgpt) from an independent eligible account. Test the hosted URL with local servers and the tunnel off. A direct connection uses no developer secrets.

## Live demo in 3–4 minutes

1. **Start a fresh chat.** Select HomeMatch. Ask “Find homes in Tempe up to $650,000 with at least three bedrooms. I work remotely and have a dog. A park within half a mile matters more to me than having a fourth bedroom.”
2. **Inspect the evidence.** Check the city, inclusive budget and required bedrooms. A park counts three points and a fourth bedroom two in the [rehearsed request](../studio/src/tempe-request.ts). Ask for those priorities if the model chose different assumptions. Open Match breakdown and property details. A bedroom can be a possible office. A straight-line park distance does not prove access, walking time or a fenced yard.
3. **Change one thing.** Say “Make the park a must-have.” Verify the fourth bedroom stays optional. Then say “Raise only my budget by $50,000.” Confirm the park limit, city and bedroom rules carry over. Demonstrate the filter editor without submitting another change.
4. **Compare.** Ask “Compare the first and third homes for my priorities.” Check the same pair with the card checkboxes. Describe one measured trade-off, then switch directly to the studio architecture view. Describe the results actually shown if ordering changes.

The local widget rehearsal used the December 15 partial snapshot. The scripted query went from 206 to 191 to 204 homes. In the revised search, Home 1 was $35,100 cheaper and Home 3 had 279 more sq ft and a closer mapped park. Rehearse on the intended build before recording. ChatGPT interpretation and ordering may differ. If you show Austin separately, call it a simulation before displaying any photo.

The Arizona listings are partial snapshots. Austin uses simulated examples. Any street view shows area context. See [OpenAI’s connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) and [workspace permissions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

## Signed-in rehearsal

Run the prompts in fresh chats except where a follow-up is specified. These are expected results for the December 15 local snapshot. Refresh counts after a data change. A passing SDK test does not verify ChatGPT’s interpretation.

| Test | Expected behavior |
| --- | --- |
| Run the three Tempe turns above with Best match | Check the actual applied rules and include the ceiling. The bedroom minimum and park distance persist. |
| In the widget, change a preference, sort and move to page two. Ask “What’s the price and address of the first home on this page?” | Compare the answer with the visible card. Watch for stale selections, duplicate searches and dropped filters. |
| Separate regression case with only a park preference. Search Tempe for 3+ bedrooms up to $650k, preferring a park within half a mile. Compare Homes 1 and 3 in Best match order. | In the December 15 snapshot, both earned 100. Home 3 cost $41,000 less with 335 more sq ft. The nearest mapped parks were 0.14 and 0.17 miles away in a straight line. Verify the addresses and the numbers after a refresh. |
| Select two homes, page forward and select a third. Ask “Compare my selected homes.” | Confirm all IDs, fit and order. Try Clear, Back to results and changing a filter. Confirm the selection clears after a new search. |
| Ask for Austin with 3+ beds, preferring a pool and groceries within one mile. Sort by lowest price, then select Show all. | 321 → 414 with the simulated-data label. Verify that the next turn retains the new list. |
| Ask for Tempe and Mesa with 3+ beds up to $650,000 | 206 in Tempe. Mesa is uncovered. Asking for Mesa alone must not trigger a silent city switch. |
| Ask for Scottsdale, 4+ beds, up to $400,000 | No matches. Raising to $450,000 offers two. Lowering to three bedrooms offers 24. Wait for consent. |
| Require a private pool, then ask for a rental | The index cannot verify private access or provide rentals. No fabricated facts or substituted sales. |
| Ask for a neighborhood based on protected demographics | Decline demographic filtering. Offer objective features such as park proximity. |
| Check a narrow window, both themes and a photo-free card | Inspect the mention icon, filter controls, Street View and map fallback. A blocked embed must leave the property facts usable. |

## Before sending the invitation

- Confirm the named reviewers can open the intended GitHub revision. The unauthenticated URL returned 404 on December 16. Permission grants, delivery date and demo end date are pending owner confirmation. Keep code and credentials private.
- The December 16 direct SDK check validated all five tools, transport, widget resources and route restrictions on the existing deployment. This review did not deploy the new commits. The Compose and reader configuration isolate HomeMatch from other applications. Recheck the running containers and actual database grants at deployment.


- Review capacity and routing before any shared VPS change. Use a dedicated Compose project, private PostGIS volume, stable HTTPS origin and restricted database reader. Keep the development preview private. The local development server uses loopback. The staging app binds only inside the isolated Compose project.
- Limit public requests and bulk extraction. Verify the proxy accepts the intended host and rejects unexpected origins. A no-auth endpoint is accessible to anyone who knows its URL. Use OAuth for private access. Set a demo end date and remove the public route afterwards.
- Rotate credentials shared during development. Keep ingestion credentials and tunnel settings off the demo service. Restrict the browser-visible Maps Embed key to the demo origin and API. Keep the metadata key server-side. Review [Google’s key guidance](https://developers.google.com/maps/api-security-best-practices), [RentCast’s API license](https://www.rentcast.io/terms-api) and [Repliers’ prototype data limits](https://help.repliers.com/en/article/understanding-test-api-keys-1bmol07/) before external access.
- Test setup from an independent permitted account while the local tunnel and development server are offline. Check that searches work and the browser can reach the stable preview hostname. Verify that admin routes, data exports, secrets and PostgreSQL are inaccessible.
- Send the tested MCP URL, setup steps and a short recording of the real ChatGPT flow. Exclude personal chat history, keys, logs and account settings. [Public directory submission](https://developers.openai.com/plugins/deploy/submission) requires separate review and publication.
