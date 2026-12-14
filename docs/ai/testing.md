# Verification

Run npm run typecheck, npm test, npm run build and git diff --check before checkpoints. Use npm run test:db with a separate disposable HomeMatch database for storage changes. Never point tests at a shared application database. No live provider calls in CI.

Test the MCP boundary over HTTP with an SDK client. Discovery, resource retrieval, widget rendering and natural-language behavior are separate observations. Record manual ChatGPT results in [the checklist](plans/checklist.md).

Before demo, build at least 15 fixture cases covering price and city, compound filters, conflicts, radius, lot size, age, priority changes, a remote-work proxy, unknown facts, absent coverage, zero matches, rental isolation, ties, refinement and comparison. Specify expected eligibility and ordering. Count hard violations over returned exact matches and flag empty results separately. Target zero violations. Keep benchmark data isolated and report measured sample sizes, environment, median and p95.
