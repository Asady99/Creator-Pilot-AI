# Creator Palette

A free-first creator workspace for planning and organising video, short-form, podcast, article and series-episode production.

## Current foundation

- Responsive project dashboard and editor.
- Content format and production-stage tracking.
- Local browser storage for working drafts.
- Versioned JSON workspace export and validated import.
- Bounded project count, title/notes lengths and duplicate-ID checks.
- Keyboard-operable project cards.
- Node syntax checks, regression tests and GitHub Actions CI.

## Important current limits

This branch is a local-first workspace foundation, not a completed hosted SaaS. Cloud sync, user accounts, AI research/script generation, media storage, voice/video generation, collaboration, billing, analytics and social publishing are not connected. No AI response or integration is simulated as successful. Drafts remain in the current browser until exported; clearing browser data can remove them.

## Architecture direction

Creator Palette is the public creator product. Forgotten AI Studio remains the private production backend. The intended next integration sequence is: owner-approved API contract, authenticated project sync, durable job queue, research/script adapters, media asset storage, render worker, review/approval package, then platform publishing connectors. Keep publishing approval separate from render approval.

## Run locally

Serve this directory with any static HTTP server (ES modules require HTTP rather than opening the file directly), then open `index.html`. Run `npm run check` and `npm test` for local validation.

## Safety

No secrets, paid model, GPU rental, billing, deployment or external publishing are enabled by this foundation.

## CircleCI Pages preview (opt-in)

The CircleCI configuration includes a separate preview-only workflow. It does not run on ordinary pushes and does not update the production deployment.

To run it, trigger a CircleCI pipeline for the desired branch with the boolean pipeline parameter `deploy_preview=true`. The CircleCI project must have the project-scoped environment variables `CLOUDFLARE_API_TOKEN` (Pages edit permission) and `CLOUDFLARE_ACCOUNT_ID`. The job validates the application and tests, builds an explicit allowlist of public site files into `dist/`, and deploys only that directory as a Pages preview using the branch name. Repository documentation, CI configuration and test files are excluded. If either variable is missing, the job stops before calling Wrangler.

Do not set `deploy_preview=true` for the production branch as a substitute for a release. Production releases remain a separate, explicitly approved operation. Cloud sync, AI generation, billing and publishing remain outside this preview deployment.
