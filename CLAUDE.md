# Daleel Backend Platform

Private backend platform for the Daleel project. Ingests Telegram content, normalizes it, provides admin dashboard + public API.

## Tech Stack
- Node.js + TypeScript (ESM) + Express
- Prisma + PostgreSQL
- gramjs (`telegram` npm package) for Telegram
- React + Vite + Tailwind for admin dashboard
- JWT auth, Zod validation

## Commands
- `npm run dev` — Start dev server with hot reload
- `npm run build` — Build TypeScript + admin dashboard
- `npm start` — Run production build
- `npm run migrate` — Run Prisma migrations
- `npm run seed` — Seed default admin user
- `npm run studio` — Open Prisma Studio
- `npm run admin:dev` — Start admin dashboard dev server
- `npm run admin:build` — Build admin dashboard

## Architecture
- `src/api/public/` — Public API (read-only, rate-limited, no auth)
- `src/api/admin/` — Admin API (JWT-protected)
- `src/ingestion/` — Telegram worker + processor
- `src/middleware/` — Express middleware (auth, rate limit, errors)
- `admin/` — React Vite admin dashboard (separate build)
- `prisma/` — Database schema + migrations + seed

## Conventions
- Zod for all input validation
- Prisma for all DB access (no raw SQL except analytics date_trunc)
- Public API always filters `status: 'published'`, never returns rawTelegramData
- Error handling via middleware, throw errors in route handlers
