# FluxGrant Learning Platform

FluxGrant is a grant lifecycle app with two portals. Grantor organizations publish opportunities, review applications, issue awards, manage budgets and subawards, approve reports, and close awards out. Grantee organizations apply, submit applications, and file expenditure reports. It is a backend-reading exercise: auth, validation, services, and repositories are kept in separate layers so you can trace each request.

## What is (and is not) in this repo

- **No database.** All data lives in a module-level JavaScript object. `src/lib/db/store.ts:15` does `structuredClone(seedData)`, and every repository reads or mutates that object. Data resets when the server process restarts. It is not shared between processes, and nothing is persisted.
- **No Prisma, PostgreSQL, Zod, or React Query.** `package.json` lists only `next`, `react`, and `react-dom` as dependencies. Validation is hand-written in `src/lib/validation/base.ts`. Client mutations use `fetch` plus `router.refresh()` (`src/hooks/use-api-mutation.ts`).
- **Real password check, custom session.** Passwords are hashed with `scryptSync` (`src/lib/auth/passwords.ts:14-16`). Sessions are HMAC-signed, base64url JSON cookies with an 8-hour expiry (`src/lib/auth/session.ts:15`, `:39-44`).
- **Domain records with no API.** Documents, compliance requirements, and closeout tasks exist only as seed data or as rows created alongside an award. No endpoint uploads a document, satisfies a compliance requirement, or completes a closeout task.

Folder map:

| Path | Contents |
| --- | --- |
| `src/app/api/` | 16 route files: auth (2), grantee (5), grantor (8), jobs (1) |
| `src/app/{grantor,grantee,login}/page.tsx`, `src/app/page.tsx` | Server-rendered pages. `/` redirects by role |
| `src/components/` | `grantor/grantor-portal.tsx` (594 lines) and `grantee/grantee-portal.tsx` (462 lines) |
| `src/lib/auth/` | session cookie, password hashing, permission matrix, request context, page-context bridge |
| `src/lib/http/` | `ApiError` subclasses and `handleRoute()` / `jsonOk()` |
| `src/lib/validation/` | `base.ts` primitives plus four `*-schemas.ts` parsers |
| `src/lib/db/` | `seed-data.ts` (demo data and credentials) and `store.ts` (the in-memory store) |
| `src/repositories/` | six repositories over the store |
| `src/services/` | eight services |
| `src/types/domain.ts` | every record, status union, and snapshot type |
| `tests/` | four `node:test` files and a helper |

## Commands

From `package.json`:

- `npm run dev`, `npm run build`, `npm start`
- `npm run lint` runs ESLint through `node node_modules/eslint/bin/eslint.js`
- `npm run typecheck` runs `tsc --noEmit`
- `npm test` runs `node node_modules/tsx/dist/cli.mjs --test tests/**/*.test.ts`. **`tsx` is not declared in `package.json`**, and there is no lockfile in the repo, so the test script depends on `tsx` already being installed. The `tests/**` glob is expanded by the shell, so how it behaves depends on which shell you use.

There is no database setup step. Log in with any seeded account.

A separate runtime lab, `tests/runtime-report-submit-atomicity.test.mjs`, is not matched by the `npm test` glob. It is run directly with `node --experimental-vm-modules --test tests/runtime-report-submit-atomicity.test.mjs` (the command given at `tests/helpers/load-typescript.mjs:2`) and is described in `docs/learning/testing-rationale.md`. A companion workshop lives in `astraupskill/` (start at `astraupskill/README.md`).

## Demo accounts

`demoCredentials` (`src/lib/db/seed-data.ts:32-58`) is imported by the login page and shown on screen (`src/app/login/page.tsx:16`, `:27`):

| Email | Password | Role | Organization |
| --- | --- | --- | --- |
| `grantor.admin@cityarts.test` | `grantor-demo` | `GRANTOR_ADMIN` | City Arts Council |
| `grantor.reviewer@cityarts.test` | `review-demo` | `GRANTOR_REVIEWER` | City Arts Council |
| `grantee.admin@eastside.test` | `grantee-demo` | `GRANTEE_ADMIN` | Eastside Youth Center |
| `grantee.manager@eastside.test` | `manager-demo` | `GRANTEE_MANAGER` | Eastside Youth Center |
| `platform.admin@platform.test` | `platform-demo` | `PLATFORM_ADMIN` | City Arts Council (`seed-data.ts:71`) |

The seed also defines a second grantor ("State Civic Innovation Office") and a second grantee ("Harbor Community Health"). Neither has any users. They exist so isolation filters have something to exclude.

## Environment

| Variable | Default | Where |
| --- | --- | --- |
| `SESSION_SECRET` | `"learning-project-session-secret"` | `src/lib/auth/session.ts:16`, `:23-25` |

With the default secret, anyone who has read this repo can forge a session cookie for any user id.

## Start reading

Start with [docs/architecture/README.md](docs/architecture/README.md), then follow [docs/learning/guided-reading-path.md](docs/learning/guided-reading-path.md).
