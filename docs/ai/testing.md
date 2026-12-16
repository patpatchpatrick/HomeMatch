# Verification

See [the code tour](../code-tour.md#what-do-the-tests-actually-prove) for the synthetic test homes, price boundary and expected results.

Run npm run typecheck, npm test, npm run build and git diff --check before checkpoints. Use npm run test:db with a separate disposable HomeMatch database for storage changes. Never point tests at a shared application database. No live provider calls in CI.

Test the MCP boundary over HTTP with an SDK client. Discovery, resource retrieval, widget rendering and natural-language behavior are separate observations. Record manual ChatGPT results in [the checklist](plans/checklist.md).

Before demo, build at least 15 fixture cases covering price and city, compound filters, conflicts, radius, lot size, age, priority changes, a remote-work proxy, unknown facts, absent coverage, zero matches, rental isolation, ties, refinement and comparison. Specify expected eligibility and ordering. Count hard violations over returned exact matches and flag empty results separately. Target zero violations. Keep benchmark data isolated and report measured sample sizes, environment, median and p95.

For the no-key preview, run npm run preview. Check both cities, change the maximum from $650,000 to $700,000 and confirm that eight fixture matches become ten. Exercise paging and sorting, then reduce the price below all samples. This validates UI and structured intent only. Test natural-language tool selection separately in ChatGPT.
