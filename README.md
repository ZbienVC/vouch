# Vouch

A marketplace for job referrals. Job seekers pay a verified employee at a target company to refer them internally, and the payment is meant to sit in escrow until the referral is confirmed.

Two sides:

- **Seekers** build a profile (resume, target roles and companies), browse referrers, and post referral requests with a budget.
- **Referrers** verify where they work, publish listings (company, role types, price), browse open requests, and take deals.

## Status

This is an early build. What works today:

- Sign-up and sign-in (Clerk), role selection and onboarding
- Seeker and referrer dashboards, referrer listings (create, toggle, delete), browse referrers
- Deal records created in Postgres via Prisma
- Avatar, resume and ID document uploads to Supabase Storage

Still stubbed or not wired yet:

- Payments and escrow (Stripe and Coinbase Commerce are in `.env.example` but not called yet)
- Work email verification: the one-time code is logged on the server instead of emailed, and a passed check is not saved
- Messaging (Stream Chat), transactional email (Resend) and analytics (PostHog)
- Browse requests uses sample data, and browse referrers falls back to sample listings when the database is empty

## Tech stack

- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui components
- Clerk for auth (`middleware.ts` protects everything except `/`, `/sign-in`, `/sign-up` and `/r/*`)
- PostgreSQL with Prisma 6
- Supabase Storage for file uploads

## Local setup

Requirements: Node 20+, a PostgreSQL database, a Clerk application and a Supabase project.

```bash
npm install
cp .env.example .env.local   # fill in the values
npx prisma db push           # create the tables from prisma/schema.prisma
npm run dev                  # http://localhost:3000
```

### Environment variables

Set in `.env.local` (names only, see `.env.example`):

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Auth |
| `DATABASE_URL` | PostgreSQL connection string for Prisma |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | File uploads from the browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase admin client (never expose it with a `NEXT_PUBLIC_` prefix) |
| `NEXT_PUBLIC_APP_URL` | Absolute links |
| `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments (planned) |
| `COINBASE_COMMERCE_API_KEY` | Crypto payments (planned) |
| `RESEND_API_KEY` | Email (planned) |
| `NEXT_PUBLIC_STREAM_API_KEY`, `STREAM_API_SECRET` | Chat (planned) |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Analytics (planned) |

### Supabase Storage

The app uploads to three buckets: `avatars`, `resumes` and `id-verification`. Resumes and ID documents are personal data, so keep `resumes` and `id-verification` private and restrict who can read, list and overwrite objects with storage policies.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | `prisma generate` then `next build` |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint via `next lint` |

## Deploy

Built for Vercel: import the repo, add the environment variables above in the project settings, and deploy. `npm run build` already runs `prisma generate`. Run `npx prisma db push` against the production database once before the first deploy.
