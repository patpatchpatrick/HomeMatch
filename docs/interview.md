# How I built HomeMatch

1. **Started with the conversation.** I wanted a buyer to change one thing, like their budget, without having to repeat everything else.
2. **Proved the connection early.** I used a real MCP client to call a small tool and read its UI resource before building search.
3. **Tested the data.** I imported one page of sales per city. That gave me 485 Phoenix and 469 Scottsdale homes to check for missing fields and coverage gaps.
4. **Made follow-ups cheap.** I stored homes and listings separately in PostgreSQL. Searches use the local index, so trying another budget costs no additional API calls.
5. **Separated needs from preferences.** Hard limits exclude unverified matches. Preferences reorder results and explain the evidence. Raising the budget from $650k to $700k took a three-bedroom search from 265 to 290 matches.
6. **Checked what buyers look for.** Housing search trends and surveys pointed to pools, cooling, parking and walkability. I used that evidence to choose which data to investigate next.
7. **Tested everyday language.** I tried an extra bedroom as a possible office and measured distance to mapped parks. I kept the assumptions visible so buyers could correct them.
8. **Compared visuals.** I tried Google Street View, Mapillary and aerial imagery at the same locations. A nearby camera can face the wrong home, so I label those views as neighborhood context.
9. **Tested the cost of better data.** One area request matched six Scottsdale listings. Two individual lookups added two more. Four of the eight records marked as having a garage actually listed a carport, so I check the type before counting garage spaces.
10. **Combined sources.** I joined OpenStreetMap places to homes in PostGIS and added optional Street View previews. Buyers can make proximity a requirement or a preference and see which place explains the match.
11. **Made the neighborhood evidence visible.** I matched all 954 homes to EPA Census block groups. “Around this home” pairs the area score with a short summary grounded in mapped places. Buyers can inspect the distances and see what influenced their preference score.
12. **Checked what a listing feed would add.** I compared three Scottsdale homes with public Zillow and Redfin snapshots. The same MLS numbers appeared on both sites. Photos, private versus shared pools and updated parking details would be valuable, but I also found conflicting prices. That made source dates and field-level evidence a priority.
13. **Prototyped a richer photo gallery.** Repliers returned no Arizona examples, so I tested its sample feed in Austin. Twenty records had 641 photo references and a mix of known and missing features. I kept the prototype separate so buyers never see a sample photo attached to a real home.
14. **Checked the limits of coverage.** All 20 gallery samples had photos, but 16 of the 557 Austin examples had none. I also searched Scottsdale and Tempe together. Only Scottsdale was indexed, so the conversation needs to say where the matches came from and keep the buyer’s criteria for the next search.
15. **Added a second provider.** I adapted Austin's sample feed to the same search contract, kept simulated homes separate and matched 499 coordinates to EPA areas. Of those homes, 484 had photos and 497 had nearby mapped places.
16. **Tested the conversation.** I used a simulated host to switch from unsupported Tempe to the Austin demo without losing the budget or bedroom count. Empty results now offer changes backed by actual counts. I documented [how the request and response work](chatgpt-flow.md).
17. **Checked the imagery buyers actually see.** Google sometimes returned a working viewer with a blank screen. I tested the panorama itself and added an opt-in wider search for nearby streets, labeled so buyers know they may be looking at a different home.

18. **Tested the same request with different evidence.** I made each search field usable as a requirement or a preference. With three bedrooms and a $650k cap, all 31 Scottsdale homes lacked pool information. The Austin sample had 13 reported pools, one unknown and 167 negatives. I tested that an optional pool changed the order and a required pool admitted only confirmed matches. A home missing both bedroom and pool information stays out of a pool-only review.

19. **Made the ranking visible.** I put preference fit beside the price and tested the same pool search in Austin and Scottsdale. A home meeting all must-haves with no preferences shows 100/100. When the buyer adds preferences, a reported mismatch can score zero and missing evidence gets a dash. The breakdown explains the difference. I also checked that a blank street panorama still gives the buyer a wider search and a Maps link.

20. **Separated the checklist from the score.** In the 414 three-bedroom Austin samples, a pool counted for three points and groceries within a mile counted for two. Meeting only the pool preference meant one of two matched and 60/100. I checked every page under all three sorts and made the active sort visible. I reused the same match indicators in Property facts and checked that asking for no pool reverses the result for a recorded negative.

21. **Adjusted the design after trying it in ChatGPT.** The original widget showed one wide card and ChatGPT repeated the homes in a different order. I made room for two cards, asked the host to keep its summary short and moved more actions into the results. In a local replay, opening details needed no extra search. Setting a $650k limit and requiring a pool narrowed 414 Austin samples to 13 while preserving the grocery preference.

22. **Showed what the search could verify.** In the Austin sample, a $500k cap, a single-family home and a reported pool left six examples. I showed the bedroom and lot targets used for ranking and put the limits of those assumptions in a separate panel. Adding four unverified wishes left the order and scores unchanged. I also checked that the HomeMatch logo remained legible in both themes.

23. **Tested street imagery through a browser tunnel.** I gave the viewer its own signed HTTPS route so it could load outside my laptop. Google found nearby outdoor panoramas for six Scottsdale homes, 19–181 meters away. I used the camera position to aim toward each home and labeled the distance. Then I tried larger lots and found a home with no panorama within 250 meters. I verified in Chrome that the widget showed a satellite map for that home and removed the redundant retry buttons. These tests used a simulated host.

24. **Let buyers refine without retyping.** The first ChatGPT panel let buyers adjust existing preferences but offered only a few new filters. I shared the preview editor with the widget and kept it collapsed while browsing. A new preference can change the order without hiding homes. Buyers can make it mandatory, remove it or cancel the draft. I verified that applying several edits takes one search and gives the host updated context.

25. **Expanded coverage with a fixed budget.** I used five requests to add Tempe and expand Phoenix and Scottsdale. The import added 2,269 homes and refreshed 51. I reused the saved map, EPA and property data. Five new Scottsdale listings matched property records I already had. I checked the new cities through the MCP client and used Mesa to test the coverage gap.

26. **Checked branding outside the widget.** The results looked right but a ChatGPT mention showed a broken icon. I switched the embedded icon to PNG and checked the bytes and size returned by the live server. Chrome rendered the icon at 20 pixels. The signed-in mention still needs a check.

27. **Tested what buyers see when they sort by price.** The cheapest listing could score 0/100. I made both price directions start with homes that satisfy at least part of the buyer’s preferences. A buyer can bring back every eligible home in one click. In Austin, 321 of 414 three-bedroom samples earned points for a pool or nearby groceries. I checked all pages in both directions.

28. **Rehearsed independent access.** I ran two local MCP clients simultaneously. One raised an Arizona budget while the other changed an Austin price view. I checked the visible listing IDs after replaying the first search. The [reviewer checklist](interview-demo.md) keeps the signed-in tests separate from those server checks.

29. **Helped buyers narrow the shortlist.** I connected card selections and conversational comparisons to the same search rules. I tested two Tempe homes with identical scores. The cheaper one offered more space, but the other was closer to a park. That made the trade-off worth showing even when the scores tied.

30. **Separated the demo from development.** I measured server capacity, transferred the indexed homes without calling the data providers again and ran HomeMatch with a database reader. I tested all five tools over private HTTPS first, then repeated the checks against the public Cloudflare hostname. The public Tempe comparison reproduced the same $41,000 trade-off as the local search. The signed-in ChatGPT rehearsal is still pending.

31. **Tested the icon separately from the widget.** The embedded PNG still showed a broken image in the ChatGPT composer. I hosted it on the staging domain and verified the public image and the icon URL on every tool. ChatGPT’s mention still needs a signed-in check.

32. **Followed one search from prompt to ranking.** I captured the real widget against the Tempe index and built a [local walkthrough](../studio/README.md). Adding a fourth bedroom as an office preference changed the order. The first and third homes both scored 100, yet the cheaper one saved $35,100 and gave up 279 sq ft. That trade-off is why I built comparison.

33. **Traced one field through both paths.** The [code tour](code-tour.md) follows bedrooms from two feeds into one model and from a buyer’s request into two rules. I verified that three required bedrooms and a fourth preferred bedroom coexist, then lowered a price ceiling by one dollar to test the boundary.

34. **Separated the live demo from the engineering walkthrough.** I show the product in ChatGPT, then explain the two paths through the codebase. The slides show why the adapters are separate, how SQL ranks the results and how the database tests prove the buyer’s requirements were enforced.

**Demo to remember.** Across Phoenix, Scottsdale and Tempe, 966 homes had at least three bedrooms and cost up to $650k. Requiring a mapped park within half a mile left 658 matches. Raising the budget to $700k kept that requirement and brought back 72 more options. These are straight-line distances to mapped park areas in a partial snapshot.

The first Austin search and photos rendered in ChatGPT. The revised controls and follow-ups after edits still need a signed-in check.

35. **Replayed the reviewer's edge cases.** I caught a duplicated bedroom preference that inflated fit and a stale offset that hid valid homes. I tested both with controlled fixtures and made the preview identify its synthetic data through every property tool.

36. **Made the search decisions easier to inspect.** I separated field definitions, bound SQL, outcome classification and explanations. I kept scoring in the database and tested every registered field against the SQL map.

37. **Rehearsed the handoff between cards and chat.** I used a local test host to change the park priority and budget, compare homes across pages and confirm which IDs went back to the model. A failed context update now shows a warning.

38. **Built the presentation around one Tempe search.** I verified all four ranking examples against the index, then traced one request through the schema, ranking, MCP and React. The [studio](../studio/README.md) keeps deeper tests and the ten-worker quota example in an optional appendix.

39. **Checked the reviewer experience.** I ran the hosted tools independently of the local server, verified the documented setup paths and tested the same budget change in a disposable preview. Installation in a second ChatGPT workspace and recording the walkthrough remain separate checks.

40. **Connected the database to buyer questions.** I traced the saved distance to Meyer Park, showed how a price refresh keeps the same home ID and used one bedroom count to explain eligibility and preference points.

41. **Checked two ways to ask for the same homes.** I ran the Tempe search with named filters and explicit rules. Both returned 206 eligible homes and scored Juniper at 60/100. I checked the query plan to confirm a park preference reads the saved distance.

42. **Checked the story against real outputs.** I compared the slide SQL with all 206 Tempe results, verified the proxy label through MCP discovery and used a redacted result excerpt to show how the widget finds the right gallery.

43. **Explained the decisions before the architecture.** I used the Tempe example to connect exploratory research, lifestyle assumptions and budget limits to the implementation. I also sent invalid arguments through a local MCP client and verified that the search service never ran.

44. **Made reliability concrete.** I chose a failed budget change as a future test case. A buyer should be able to retry with the revised budget and all other filters intact.

45. **Separated automated results from live checks.** I counted 76 application tests and 30 isolated database tests. I rehearse conversations in ChatGPT separately. I also show how a buyer can tell an empty search from an unsupported market, a missing fact or a failed request.

46. **Tracked down the missing Street View button.** I compared the deployed widget with the local viewer and traced the difference to the public route and browser configuration. A new integration test checks that a signed preview only works for the intended home and host.

47. **Checked the map inside the widget.** The public endpoint passed its checks, but Chrome showed a Google activation error inside the frame. After enabling Maps Embed, I opened a Tempe card in a Chrome test host and verified the actual street and satellite imagery from staging.

## What I would fund next

- **Walk Score, Bike Score and Transit Score.** Evaluate the [Walk Score API](https://www.walkscore.com/professional/pricing.php) and license offline ranking and display where needed. Check coverage against the EPA baseline.
- **Verified listing photos and facts.** License a feed with photo rights and richer fields, then measure how many unknowns it resolves for pools, garages and home offices.
- **Walking, cycling and commute routes.** Use entrances, route networks and travel times for requests like “a ten-minute walk to groceries.”
- **Broader coverage and refreshes.** Increase the data budget for more markets, fresher prices and faster detection of inactive listings.
