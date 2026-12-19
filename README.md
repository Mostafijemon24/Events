<p align="center">
  <img src=".github/assets/banner.jpg" alt="Events AI — Event operations SaaS — registrations, paid tickets, QR check-in, campaigns and analytics in one workspace." width="100%">
</p>

<h1 align="center">Events AI</h1>

<p align="center">
  <b>Event operations SaaS — registrations, paid tickets, QR check-in, campaigns and analytics in one workspace.</b>
</p>

<p align="center">
  <a href="https://github.com/Mostafijemon24/Events/actions/workflows/ci.yml"><img src="https://github.com/Mostafijemon24/Events/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?logo=prisma" alt="Prisma and PostgreSQL">
  <img src="https://img.shields.io/badge/payments-Stripe-635BFF?logo=stripe&logoColor=white" alt="Stripe">
  <img src="https://img.shields.io/badge/auth-NextAuth-7C3AED" alt="Auth.js">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-proprietary-red" alt="Proprietary licence"></a>
</p>

<p align="center">
  <a href="#stack">Stack</a> ·
  <a href="#local-setup">Local setup</a> ·
  <a href="#payments">Payments</a> ·
  <a href="#check-in">Check-in</a> ·
  <a href="#deploy-github--vps">Deploy</a>
</p>

<p align="center">
  <img src=".github/assets/screenshot-dashboard.jpg" alt="Events AI dashboard: events, registrations, revenue, attendance funnel and upcoming events (design prototype)" width="100%">
</p>

---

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

## License

Copyright © 2026 Md Mostafijur Rahman. All rights reserved. See [LICENSE](LICENSE).

---

<div align="center">

### Author

**Md Mostafijur Rahman (Mostafij Emon)**<br>
Lead Website Designer &amp; full-stack developer · Dhaka, Bangladesh

[![Portfolio](https://img.shields.io/badge/Portfolio-mostafijemon.com-0D152C?style=flat-square)](https://mostafijemon.com)
[![GitHub](https://img.shields.io/badge/GitHub-Mostafijemon24-181717?style=flat-square&logo=github)](https://github.com/Mostafijemon24)
[![Email](https://img.shields.io/badge/Email-hello%40mostafijemon.com-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:hello@mostafijemon.com)

If this project is useful to you, please give it a ⭐. It helps other people find it.

</div>
