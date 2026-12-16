# Architecture decisions

These decisions guide the build. See the [checklist](ai/plans/checklist.md) for implemented scope.

| Decision | Rationale and revisit trigger |
| --- | --- |
| Modular TypeScript monolith | Share contracts across the server and CLI. Split workers if ingestion competes with search. |
| Index first | A follow-up must cost zero provider calls. Publish snapshot age and coverage. |
| PostgreSQL and PostGIS | Combine filters, relations and radius queries. Check query plans and latency before adding a search cluster. |
| Deterministic ranking | Evidence and weights should explain every change in order. |
| Normalize at provider boundaries | Preserve external IDs and timestamps so a second licensed feed need not change tool responses. |
| Reserve quota before I/O | Count each attempt, including retries. Disable live search and keep ingestion manual. |
| Unknown remains unknown | Reject unverifiable hard matches. Report missing preference evidence separately. |
| Enrich offline | Avoid per-result latency and external requests. Label straight-line distances and image provenance. |
| Separate properties and listings | A home persists across price changes and sale or rental offerings. |
| MCP Apps with Streamable HTTP | Keep tool output useful in a text client and verify rendering independently in ChatGPT. |
| Partition real and sample searches | One dataset per city for now. SQL filters by status. Label samples in results, details, coverage and cards. Split market identity before supporting both datasets for one city. |
| Keep media separate from chat context | The local index stores authorized photo references, MCP returns photo counts and the widget receives galleries by listing ID. The browser loads media on demand. |
| Share search rules across MCP, SQL and preview | A single field definition governs allowed comparisons. Unknowns earn zero. Confirmed misses rank lower at equal fit. A separate review action preserves other requirements. |
| Isolate the recording studio | Keep Remotion, presenter controls and captures in a local package with its own lockfile. The MCP deployment stays independent of video tooling. |

## Canonical targets and fixture isolation

A repeated comparison contributes once at the strongest submitted priority, including across legacy and canonical inputs. Resolve conflicting requirements before SQL. Keep raw request limits in place even for repeated rules. Use the existing text status columns for a fixture dataset confined to disposable imports. This needs no migration or change to indexed snapshots.
