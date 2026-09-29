# FluxGrant Learning Platform

FluxGrant is a grant and funding lifecycle management platform built as a learning artifact for backend-oriented product engineering. It supports separate grantor and grantee portals, tracks opportunities, applications, awards, budgets, reporting periods, compliance requirements, subawards, documents, notifications, and closeout workflows, and keeps auth, validation, services, and repositories explicitly separated.

## What is in this repo

- `src/app`: Next.js pages and REST route handlers
- `src/components`: Thin UI components that call the API
- `src/lib/auth`: Signed-cookie auth and RBAC boundary
- `src/lib/validation`: Request validation modules
- `src/repositories`: In-memory persistence boundary designed to be replaceable
- `src/services`: Business workflows and state transitions
- `docs/architecture`: System-level architecture notes
- `docs/learning`: Guided code-reading material, flow traces, build journal, and testing rationale

## Stack choice

This build keeps the default Next.js + React + TypeScript + Tailwind foundation, but intentionally does not add Prisma, PostgreSQL, Zod, or React Query because the project was requested as a no-new-installs learning exercise. The code is still structured so those tools could replace the in-memory store and handwritten validators later.

## Verification

- `npm test` runs the focused architecture tests.
- Full `npm run build` / `npm run typecheck` is not currently available in this workspace because the `next` package is not fully present in `node_modules`.

## Start reading

Begin with [docs/architecture/README.md](docs/architecture/README.md), then follow [docs/learning/guided-reading-path.md](docs/learning/guided-reading-path.md).
