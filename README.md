# HomeMatch

A ChatGPT plugin for finding US homes by requirements and preferences. The first milestone provides a local MCP server and an isolated PostgreSQL 17 / PostGIS 3.6 database. **No markets are indexed yet.** The only tool is a read-only connection check. It makes no provider calls and does not check database readiness.

## Run locally

Use Node 24, npm and Docker Compose. The diagnostic works without Docker or API keys.

```sh
npm ci
npm run dev
```

Check `curl http://127.0.0.1:3100/health` for liveness. For MCP Inspector, run `npx @modelcontextprotocol/inspector@latest`, select Streamable HTTP and connect through the Inspector proxy to `http://127.0.0.1:3100/mcp`. List tools and call `check_connection` with `{}`. It should return `connected: true`. The app listens on loopback and accepts only local Host and Origin headers. Restart dev after editing the widget to rebuild its bundle.

```sh
npm run typecheck
npm test
npm run build
npm start
```

Stop the dev server before starting the compiled version. The test suite starts its own HTTP listener and uses the official MCP client.

## Local database

From the project root after `npm ci`, run the following commands. The PostGIS image uses AMD64 emulation on Apple Silicon.

```sh
docker compose up -d --wait db
npm run db:migrate
docker compose --profile test up -d --wait test-db
npm run test:db
docker compose --profile test stop test-db
```

The development database uses `127.0.0.1:55432` and the persistent `homematch_pgdata` volume. Tests create and drop a unique database on a separate temporary instance at `127.0.0.1:55433`. Use `docker compose --profile test down` to stop both while preserving development data.

Migrations enable PostGIS and install the eight application tables. After changing the schema, run `npm run db:generate`, review the SQL, then rerun migrations and tests. Drizzle Kit can quote the entire custom geography type. Verify that any new spatial column uses unquoted `geography(Point,4326)`.

### Configuration

Defaults work without a file. For overrides, copy `.env.example` to `.env` only if absent. Keep it private. These loopback defaults are for local development only.

| Variable | Purpose |
| --- | --- |
| PORT | Local MCP and liveness port, default 3100 |
| POSTGRES_PASSWORD | Local development database password. Set before first startup. Changing the file alone does not update an existing volume. |
| RENTCAST_API_KEY | Reserved for the future ingestion CLI. Leave empty for local tests. |
| RENTCAST_REQUEST_BUDGET | Planned maximum of 30 attempts per configured budget period. Enforcement is pending. |
| RENTCAST_LIVE_SEARCH_ENABLED | Reserved and false. No provider integration is active. |

## Verify in ChatGPT

This step requires an eligible workspace, tunnel permissions and account interaction. Follow the [Secure MCP Tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) to create a tunnel associated with the target workspace. Install [tunnel-client](https://github.com/openai/tunnel-client/releases/latest). Keep the dev server running. In a separate shell outside the repo, provide the tunnel runtime key as `CONTROL_PLANE_API_KEY` and set `TUNNEL_ID` to the assigned ID.

```sh
tunnel-client init --sample sample_mcp_remote_no_auth --profile homematch \
  --tunnel-id "$TUNNEL_ID" --mcp-server-url http://127.0.0.1:3100/mcp
tunnel-client doctor --profile homematch --explain
tunnel-client run --profile homematch
```

1. Open ChatGPT Plugins and select **+ → Add custom MCP server**. Enter HomeMatch and a short description.
2. Under **Connection**, select **Tunnel**, select the matching tunnel and choose no authentication for this local diagnostic. Review the warning, then select **Create as a plugin**.
3. Confirm only `check_connection` appears. Install the plugin and select it with `@` in a new chat.
4. Ask “Check the HomeMatch connection.” Verify the rendered card says “Connected” and indicates search is unavailable. Record this separately from the automated client test.

See [OpenAI connection instructions](https://developers.openai.com/plugins/deploy/connect-chatgpt) and the [MCP Apps quickstart](https://developers.openai.com/plugins/build/app-quickstart). Do not expose this development server directly to the public internet.

## Project guide

[Architecture](docs/ai/architecture.md) · [Decisions](docs/decisions.md) · [Implementation plan](docs/ai/plans/implementation.md) · [Phase checklist](docs/ai/plans/checklist.md) · [Engineering guides](docs/ai/README.md)
