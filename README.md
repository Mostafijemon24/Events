# Events AI

Event operations SaaS: registrations, payments, tickets, QR check-in, campaigns, and analytics. Visual design follows the existing Event OS UI — this is not a WordPress plugin.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4
- PostgreSQL + Prisma
- NextAuth (credentials + optional Google/GitHub)
- Stripe Checkout + webhook (`/api/webhooks/stripe`) for paid tickets
- Resend for email (messages stay `QUEUED` until a provider accepts them)
- Recharts, signed QR codes, role-based access

## Local setup

```bash
cp .env.example .env
# Set AUTH_SECRET to a long random string (openssl rand -base64 32)

npm install
npm run db:up          # skip if you already have Postgres
npx prisma migrate deploy
npm run db:seed        # blocked when NODE_ENV=production

npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Seeded demo login (development only): `amara@nexus.com` / `nexus-demo`. Set `NEXT_PUBLIC_DEMO_LOGIN=true` to prefill those fields. Postgres is mapped to host port **5433**.

## Payments

Paid tickets require `STRIPE_SECRET_KEY`. Without it, checkout returns **503** unless `ALLOW_DEV_CHECKOUT=true` (local only). Confirmation never marks an order paid from a frontend success screen — Stripe `payment_status=paid` or the signed webhook does.

Promo codes come from `PROMO_CODES` (`code:percent`, comma-separated). Platform fee from `PLATFORM_FEE_BPS` (default 400 = 4%).

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

## Check-in

`/check-in` uses a camera QR scanner (`BarcodeDetector`) plus manual QR / registration ID entry and name/email search. Tickets encode a signed payload (`eai1.r.<registrationId>.<mac>`). Duplicate scans take a row lock; the second request returns already checked in. Check-in staff, event managers, and owners may call the API.

## Email

Set `RESEND_API_KEY` and `EMAIL_FROM`. If unset, rows are stored as `QUEUED` in Marketing → Inbox and printed to the server log.

## Tests and production build

```bash
npm test
npm run lint
npm run build
```

Docker image: `docker build -t events-os .` (expects env at runtime: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`).

## Deploy (GitHub → VPS)

1. Set production env on the server (never commit `.env`).
2. `git pull` then `npx prisma migrate deploy`.
3. Build with `prisma generate && next build`, or run the Dockerfile.
4. Do **not** seed production. Seed truncates the database.

Required production env: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL` (public HTTPS origin). For paid events also `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.

## Roles

Owner, Event Manager, Marketing, Check-in Staff, Viewer.

## Reference

- `reference/events-ai.html` — bundled prototype
