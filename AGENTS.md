# AGENTS.md — Reservio Coding Agent Instructions

This repository contains the Reservio MVP, a room and facility booking web application. These instructions apply to all coding agents and automated development tools working in this repository.

## Mandatory reading order

Before inspecting or changing implementation files, read these documents in order:

1. `AGENTS.md` — this entrypoint and agent rules.
2. `prd.md` — canonical product requirements, MVP scope, business rules, database schema, functional requirements, and acceptance criteria.
3. `docs/system-design.md` — system/context/architecture diagrams, use cases, activity flows, sequence diagrams, ERD companion, reservation state machine, backend operation contracts, RLS matrix, and technical decisions.
4. `docs/local-development.md` — local runtime, development Supabase configuration, environment variables, setup commands, and local demo procedure.
5. `project-brief.md` — ordered implementation phases, dependencies, task checklists, outputs, and quality gates.

Do not begin implementation until all five documents have been read.

## Source-of-truth hierarchy

- **Product scope and business behavior:** `prd.md` is authoritative.
- **Diagrams and detailed technical contracts not fully specified by the PRD:** `docs/system-design.md` supplements the PRD. It must not silently change product scope or business rules.
- **Implementation order and phase completion:** `project-brief.md` is authoritative.
- **Existing code:** inspect it and preserve valid work unless it conflicts with the documents above. Do not assume the repository is empty.

If documents disagree, do not silently choose a behavior. Report the conflict and its impact. The PRD wins for product/business requirements; system-design wins for technical details that the PRD leaves unspecified. Ask the project owner only when the conflict affects scope, security, data integrity, or requires an irreversible choice.

## Non-negotiable product constraints

- Product name: Reservio.
- Product type: web-based room and facility booking management system.
- MVP roles: `user` and `admin` only.
- Database: a dedicated non-production Supabase development project using PostgreSQL; authentication: Supabase Auth.
- Runtime target: local development only. The Next.js application runs on `http://localhost:3000`; do not deploy or publish it.
- Core application tables: `profiles`, `facilities`, `reservations`, `notifications`.
- Passwords are managed only by Supabase Auth; never duplicate passwords in application tables.
- Reservation statuses: `pending`, `approved`, `rejected`, `cancelled`.
- `pending` and `approved` block time slots. `rejected` and `cancelled` do not.
- Public registration must never allow a user to choose or self-assign `admin`.
- Reservation conflict prevention must be atomic and server/database enforced, including concurrent requests.
- User data access must be restricted by ownership; admin capabilities must be verified server-side and by database policy.
- No payment, third-party messaging, recurring booking, QR check-in, native mobile app, or extra role in the MVP.
- UI language: Bahasa Indonesia. Time interpretation: `Asia/Jakarta`.
- Design direction: minimalist, clean, premium, Apple-inspired.

## Engineering rules

1. Implement only the MVP unless the project owner explicitly approves a scope change.
2. Follow Project Brief phases in order. Do not skip a quality gate because a page looks complete.
3. Do not use mock/static data as a substitute for database-backed MVP behavior.
4. Enforce authorization on the server and through Supabase RLS. Frontend route guards alone are insufficient.
5. Never expose `SUPABASE_SERVICE_ROLE_KEY`, access tokens, passwords, or other secrets to the browser or repository.
6. All database schema changes must be represented by reproducible SQL migrations committed to the repository.
7. Validate input server-side. Client validation is only a UX aid.
8. Treat reservation creation, review, cancellation, and notification creation as trusted operations with explicit authorization and transactional consistency.
9. Preserve reservation history. Deactivate facilities with booking history rather than deleting them.
10. Keep loading, empty, success, error, unauthorized, not-found, and schedule-conflict states clear and localized.
11. Local-development-only constraint: do not configure hosting, publish the app, deploy to Vercel, or create a production environment. Keep the app runnable from localhost. Do not perform destructive database operations without explicit authorization.
12. Do not claim a feature or phase is complete until its acceptance criteria and tests pass. The final deliverable is a working local demo, not a hosted release.

## Required workflow for every phase

Before starting a phase:

- Confirm its dependencies and quality gate from `project-brief.md`.
- Identify the relevant PRD requirements and system-design diagrams.
- Inspect the existing implementation and Git changes.

After completing a phase:

- Run available lint, type-check, test, and build commands as appropriate.
- Report files created/modified, migrations, configuration changes, tests run, results, assumptions, and blockers.
- Update the checklist in `project-brief.md` only when that phase's quality gate passes.
- Record material implementation decisions in `IMPLEMENTATION_LOG.md` or the repository README.
- Continue to the next phase only when dependencies and quality gates pass.

## Required documentation consistency

If a change affects scope or business behavior, update `prd.md` and any related tests. If it affects diagrams, data relationships, operation contracts, or authorization, update `docs/system-design.md` and migrations in the same change. If it affects work order or quality gates, update `project-brief.md`. Never leave diagrams or documentation knowingly stale.

<!-- BEGIN:nextjs-agent-rules -->
## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.
<!-- END:nextjs-agent-rules -->
