# Creator Palette → CreatorPilot Cloud Integration Contract (Draft)

Status: documentation-only integration contract. The local Creator Palette remains local-first; the separate CreatorPilot API is already deployed. This document records the verified boundary between them and the safe integration sequence.

## Verified current state

### GitHub application: Creator Palette

- The public `Creator-Pilot-AI` repository contains a browser-only workspace.
- Project data is stored in `localStorage`; export/import uses `schemaVersion: 1`.
- Current project model: `{ id, title, format, stage, notes, createdAt, updatedAt }`.
- The local app has no connected cloud sync, user sign-in, AI generation or script-history API client. The README correctly describes these as not connected.
- CI validates the local workspace modules and tests. The local app must remain usable if the cloud API is unavailable.

### Deployed Cloudflare API: `creatorpilot-api`

Read-only Cloudflare account inspection on 2026-12-07 confirmed:

- Worker `creatorpilot-api` exists; Workers.dev is enabled and preview URLs are disabled.
- Active deployment is 100% on version `05e254be-4ac2-4836-b016-76b20fa2dfbd`, uploaded 2026-11-18. This is an existing deployment, not a change made by this PR.
- Worker bindings: D1 `DB` and Workers AI `AI`.
- D1 database `creatorpilot_db` has 8 applied migrations and 20 application tables (plus Cloudflare's internal `_cf_KV`).
- Read-only row counts: users 1, workspaces 1, projects 1, scripts 0, script_versions 0, ai_usage rows 1. The existing project is `YouTube Script Lab` in draft state. The only usage-ledger row is dated 2026-11-18; no AI generation was invoked during this audit.

### Existing deployed API routes

The deployed Worker source contains these relevant routes:

| Method | Path | Current role |
|---|---|---|
| GET | `/api/health` | Health and database status |
| GET | `/api/auth/status` | First-owner setup status |
| POST | `/api/auth/register` | Initial owner registration |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/me` | Current authenticated user |
| GET / POST | `/api/projects` | List/create projects |
| GET / POST | `/api/scripts` | List/create scripts |
| POST | `/api/ai/youtube-script` | Generate a YouTube script draft |
| POST | `/api/ai/creator-tool` | Run a bounded creator tool |
| GET / POST | `/api/prompts` | Prompt library |
| GET / PUT | `/api/blueprint` | Master blueprint |

These are unversioned existing routes. The proposed `/api/v1` paths below are not implemented and must not be represented as live endpoints.

## First MVP: existing AI Script Writer

The deployed `/app` UI already contains a YouTube Script Writer form with:

- Title and topic
- Project selection
- Audience
- Duration (1–10 minutes)
- Language and voice/tone
- Optional research notes/source material

The form calls `POST /api/ai/youtube-script`. The Worker checks the authenticated user's project belongs to their workspace, enforces a server-side limit of three AI drafts per user per day, and calls Cloudflare Workers AI model `@cf/zai-org/glm-4.7-flash`. It requests five distinct hooks, timed script beats, on-screen directions, payoff, close and fact-check notes. The UI then saves the script through `POST /api/scripts` with status `draft`; publishing is not performed.

**Known UI/UX mismatch to fix in a reviewed code change:** the API returns five hooks, but the result renderer uses `hooks.slice(0,2)` and the saved script body labels the section “TOP TWO HOOKS”. The button says “Generate five hooks and script”. Decide whether all five hooks should be displayed; the current interface does not show all five.

### $0 model and quota boundary

[Cloudflare's current Workers AI pricing documentation](https://developers.cloudflare.com/workers-ai/platform/pricing/) states a free allocation of 10,000 Neurons per day. Cloudflare's [July 2026 model availability notice](https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/) lists `@cf/zai-org/glm-4.7-flash` among models available on Workers Free. If the free allocation is exhausted, requests fail; this contract does not enable a paid plan, billing method, paid fallback or prepaid credits. The application's three-draft limit is an additional per-user guard, not a guarantee that every three requests fit within the account-wide neuron allowance.

No AI generation request was sent during this audit, so no inference quota was consumed.

## Integration boundary and data mapping

The local Creator Palette is not yet connected to the deployed CreatorPilot API. Do not confuse the existing deployed API with a working integration from the local GitHub application.

### Same-origin authentication constraint

The deployed Worker serves its own UI and uses relative same-origin API calls. Its session cookie is `cp_session` with `HttpOnly; Secure; SameSite=Lax`. The current Worker source does not emit an `Access-Control-Allow-Origin` header or define a CORS origin allowlist. Therefore, the local Creator Palette must not call the Worker from another origin as though cross-origin browser access were already enabled. Do not add wildcard CORS. Choose one of these reviewed designs before integration:

1. Serve the Creator Palette UI from the same Worker origin and use same-origin session calls; or
2. Add a strict, explicit origin allowlist, credentialed CORS, CSRF protection, and tests for each approved app origin.

Until one is implemented and tested, the existing Worker UI at `https://creatorpilot-api.bakhatfraz.workers.dev/` is the separate same-origin Script Writer surface; the GitHub local workspace remains local-only.

- Browser project `id/title/format/stage/notes/createdAt/updatedAt` does not map losslessly to the current D1 `projects` table. The table has `title`, `description` and `status`, but no `format` or `notes` columns. A migration or versioned metadata field is required before full-fidelity sync.
- The deployed API currently uses unversioned `/api/*` paths. The `/api/v1` paths below are a future contract proposal only.
- Script rows map to `scripts`; content updates should append immutable `script_versions` records.
- `ai_usage` is a server-enforced quota ledger, not a client-controlled counter.
- Mutations must append `audit_logs` with actor, workspace, action and entity IDs; redact content and secrets from metadata.

## Proposed versioned endpoints for a future integration

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/workspaces` | List only workspaces the authenticated user belongs to |
| POST | `/api/v1/workspaces` | Create a workspace owned by the authenticated user |
| GET | `/api/v1/workspaces/:workspaceId/projects` | List workspace projects |
| POST | `/api/v1/workspaces/:workspaceId/projects` | Create a project |
| PATCH | `/api/v1/workspaces/:workspaceId/projects/:projectId` | Update title, format, stage or notes |
| GET | `/api/v1/workspaces/:workspaceId/projects/:projectId/scripts` | List scripts for a project |
| POST | `/api/v1/workspaces/:workspaceId/projects/:projectId/scripts` | Create a script |
| PATCH | `/api/v1/workspaces/:workspaceId/scripts/:scriptId` | Update a script and append an immutable version |
| GET | `/api/v1/workspaces/:workspaceId/scripts/:scriptId/versions` | Read version history |
| POST | `/api/v1/workspace/import` | Import a validated schemaVersion 1 backup after explicit confirmation |

## Security requirements

- All private routes require a verified user session. The server derives actor and workspace permissions from the session; never trust client-supplied `user_id`, `owner_user_id` or role.
- Scope every query through `workspace_members` and the selected workspace. Return 404 for resources outside the caller's workspace.
- Use JSON, bounded request bodies, strict allowlists, rate limits, security headers and audit events for mutations.
- Never expose password hashes/salts, session secrets or provider credentials.
- No public workspace write route, arbitrary SQL, cross-workspace lookup or automatic destructive sync.
- Script generation must preserve the no-fabrication instruction and fact-check notes. Scores are heuristic editorial signals, not predictions of views or retention.
- No script or content is published automatically. Human approval remains separate from generation and saving.

## Local-to-cloud migration

1. Keep local mode working if the API is offline.
2. Offer an explicit owner-controlled import; never overwrite cloud data silently.
3. Validate schemaVersion, size limits, unique IDs, title/format/stage allowlists and content bounds on the server.
4. Use deterministic IDs and idempotency keys to make retries safe.
5. Return per-record outcomes; do not report success for skipped or rejected records.
6. Preserve an exportable local backup until the owner verifies the cloud copy.

## Acceptance tests before activation

- Unauthenticated requests are rejected.
- User A cannot read or mutate User B's workspace, projects, scripts or versions.
- Client-supplied owner/user IDs are ignored.
- Project round-trip preserves format and notes without silent data loss.
- Script update appends exactly one version; retries are idempotent.
- Invalid/oversized imports fail without partial replacement.
- AI quota is enforced server-side and is not bypassable by client requests.
- Script Writer displays the five returned hooks consistently with its button copy.
- Empty/invalid AI output preserves the user's form and does not create a script row.
- Successful generation saves exactly one draft; no publish/send action is invoked.
- Audit events exist for every successful mutation.
- API outage leaves local editing/export usable.
- No secrets appear in responses, logs or audit metadata.

## Explicitly not done by this PR

No Worker code, D1 schema or data, secret, OAuth provider, AI provider configuration, billing, R2 storage, deployment, AI inference or publishing action was changed. This PR remains a documentation-only draft.
