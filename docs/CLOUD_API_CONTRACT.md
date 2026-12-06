# Creator Palette Cloud API Contract (Draft)

Status: design-only contract, not an implemented or deployed API.

## Verified current state

- The browser application stores its workspace in `localStorage`.
- The current project model is `{ id, title, format, stage, notes, createdAt, updatedAt }`.
- Export/import uses `schemaVersion: 1`; import replaces the local workspace only after a confirmation prompt.
- The connected Cloudflare D1 database already contains `users`, `workspaces`, `workspace_members`, `projects`, `scripts`, `script_versions`, `ai_usage` and `audit_logs`.
- The `creatorpilot-api` Worker has a D1 binding, but this document does not assert that these endpoints exist or are live.

## API boundary

Base path: `/api/v1`.

All private routes require a verified user session. The server derives the actor and permitted workspace from the session; it must never trust a client-supplied `user_id`, `owner_user_id` or role. Every query must be scoped through `workspace_members` and the selected workspace. Return 404 for resources outside the caller's workspace to avoid leaking their existence.

Use JSON, bounded request bodies, strict allowlists, rate limits, security headers and audit events for mutations. Never expose password hashes/salts, session secrets or provider credentials.

## Proposed endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/workspaces` | List only workspaces the authenticated user belongs to |
| POST | `/workspaces` | Create a workspace owned by the authenticated user |
| GET | `/workspaces/:workspaceId/projects` | List workspace projects |
| POST | `/workspaces/:workspaceId/projects` | Create a project |
| PATCH | `/workspaces/:workspaceId/projects/:projectId` | Update title, format, stage or notes |
| GET | `/workspaces/:workspaceId/projects/:projectId/scripts` | List scripts for a project |
| POST | `/workspaces/:workspaceId/projects/:projectId/scripts` | Create a script |
| PATCH | `/workspaces/:workspaceId/scripts/:scriptId` | Update a script and append an immutable version |
| GET | `/workspaces/:workspaceId/scripts/:scriptId/versions` | Read version history |
| POST | `/workspace/import` | Import a validated schemaVersion 1 backup after explicit confirmation |

No public workspace endpoint, anonymous write route, arbitrary SQL, cross-workspace lookup or automatic destructive sync is permitted.

## Data mapping

- Browser project `id/title/format/stage/notes/createdAt/updatedAt` maps to `projects.id/title/description/status/created_at/updated_at` only after an explicit migration mapping is agreed. The existing `projects` table has no `format` or `notes` columns, so do not silently discard these fields. A migration or a separately versioned metadata column is required before full-fidelity sync.
- Script rows map to `scripts`; each successful content update appends `script_versions` with a monotonically increasing version number.
- `ai_usage` is a server-enforced daily quota ledger, not a client-controlled counter.
- Mutations append `audit_logs` with actor, workspace, action and entity IDs; redact content and secrets from metadata.

## Local-to-cloud migration

1. Keep local mode working if the API is offline.
2. Offer an explicit owner-controlled import; never overwrite cloud data silently.
3. Validate schemaVersion, size limits, unique IDs, title/format/stage allowlists and content bounds on the server.
4. Use deterministic IDs and idempotency keys to make retries safe.
5. Return per-record outcomes; do not report success for skipped or rejected records.
6. Preserve an exportable local backup until the owner verifies the cloud copy.

## AI generation boundary

AI generation is not part of the initial sync contract. Add it only as a separate authenticated endpoint after model/provider, privacy, quota, cost ceiling and retention rules are approved. Paid fallback must be hard-disabled. Never send workspace content to an unapproved free-tier provider.

## Acceptance tests before activation

- Unauthenticated requests are rejected.
- User A cannot read or mutate User B's workspace, projects, scripts or versions.
- Client-supplied owner/user IDs are ignored.
- Project round-trip preserves format and notes without silent data loss.
- Script update appends exactly one version; retries are idempotent.
- Invalid/oversized imports fail without partial replacement.
- Audit events exist for every successful mutation.
- API outage leaves local editing/export usable.
- No secrets appear in responses, logs or audit metadata.

## Explicitly not done

No Worker code, D1 schema, data, secret, OAuth provider, AI provider, billing, R2 storage or deployment was changed by this contract.
