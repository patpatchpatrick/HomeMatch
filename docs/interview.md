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

**Demo to remember.** Across both cities, 265 homes had at least three bedrooms and cost up to $650k. Preferring a park within half a mile changed the order. Requiring it left 165 matches. Raising the budget to $700k kept that requirement and brought back 18 more options. These are straight-line distances to mapped park areas in a partial snapshot.

Still to verify in ChatGPT — natural-language follow-ups and widget behavior inside the host.
