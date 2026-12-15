# HomeMatch

Build a conversational search for US homes through ChatGPT. Optimize for an honest, useful follow-up question in a short interview demo. Keep added infrastructure and API spend at $0.

## Start here

Read [the docs index](docs/ai/README.md) and the relevant guides before changing behavior. Use the [implementation plan](docs/ai/plans/implementation.md) for priorities and the [checklist](docs/ai/plans/checklist.md) for verified progress. Keep durable guidance separate from temporary plans. Record consequential choices in [decisions](docs/decisions.md).

At each milestone, keep [the interview walkthrough](docs/interview.md) current. Use a short, high-level list of decisions, experiments and what changed as a result. Keep unverified work separate.

## Working agreement

- Use strict TypeScript, npm and the committed lockfile. Keep business logic out of MCP handlers and UI components.
- Check current OpenAI plugin and MCP Apps documentation before integration changes. Use official SDKs. Test discovery and invocation over HTTP. Record ChatGPT verification separately.
- Search only indexed records. Keep hard constraints strict even when evidence is missing. Explain preferences, trade-offs and proxies. Never invent data or filter by protected characteristics.
- Keep ingestion and writes off the public tool surface. No paid requests, live provider tests, deployment or changes to other apps without explicit authorization. Pause for account interaction or new credentials.
- Keep secrets, personal contact data, raw payloads and user prompts out of Git and logs. Use dedicated HomeMatch databases and volumes. Never reuse ScapeGOAT infrastructure state.
- Run type checks, relevant tests and git diff --check at each checkpoint. Update the matching guide and checklist with evidence and gaps. Commit focused changes.
