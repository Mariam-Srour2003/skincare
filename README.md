# Skincare Tracker

Full-stack skincare routine tracking application built with Next.js, TypeScript, Prisma, and MySQL.

## The Story Behind This

I am a Lebanese web developer. These days, Lebanon is going through a war, and I have been displaced. The news, the sounds, and the constant uncertainty affected my stress levels, mental health, and ability to think clearly. That stress took a visible toll on my skin and pushed it to a state I had never seen before.

So I decided to build a routine and actually stick to it.

As a developer, I wanted to channel some of that energy into something practical, so I used vibe coding with GitHub Copilot to build this skincare routine tracker. I run it locally and actively use it to track my own routine. That means I am both the developer and the user, which is often the fastest way to discover what is missing, what needs fixing, and what should come next.

This project is also part of testing a bigger idea: when you build something you genuinely use, you care about details differently.

## A Note on the Code

This is my first time working with this framework. As a first public version, there are still rough edges, unstructured parts, and areas that need cleanup. That is intentional and honest. I am learning by building, improving it with Copilot as I go.

One thing I learned early: Copilot is very helpful, but it is not a replacement for technical direction. Treating it like a non-technical product manager gave inconsistent results. You still need working knowledge of database design and application logic to give clear direction. The AI can accelerate execution, but the architecture and decisions still come from you.

## What This App Does

**Today**
- Morning and night routines side by side; the one that matters right now comes first
- Tap a step to tick it, or mark a whole routine done
- Last 7 days at a glance, current streak and best streak
- Two-tap skin and stress check-in
- Reminder to add today's skin photo, and a list of products that are expiring or running low

**Daily journal** (any day, past days included)
- Skin rating, stress level, sleep, water, concerns (breakouts, dryness, redness…) and notes
- Several progress photos or short videos per day, with area and caption
- Photos you took earlier can be added to the right day later, or moved to another day
- Future days show a read-only preview of what's planned

**Photos**
- All progress photos and videos by month
- Compare any two photos side by side or with a before/after slider

**Products**
- Photo, brand, type, when to use it, key ingredients, notes
- Recommended / not recommended / not sure, with who recommended it or why not
- How often (every day, N days a week, or only when needed), amount per use, how to apply
- Opened date and period-after-opening, so expiry is tracked; price and cost per use
- Favorite, in use, running low (restock list)
- Dated notes over time ("week 2: some purging on the chin")
- Product page with usage in the last 4 weeks vs. planned frequency, last used, and which routines use it
- Card or table view, with filters

**Routines**
- One everyday routine per period, plus routines for specific days (e.g. Differin nights)
- Drag or arrow reordering, per-step instructions
- Checks while you build: retinoid with acids, benzoyl peroxide or vitamin C; AHA with BHA; retinoid in the morning; missing or misplaced sunscreen; step order; not-recommended products; products used more often than their set frequency
- Duplicate a routine
- Editing a routine updates today and future days only; tracked history is kept as it was

**History and insights**
- Month calendar with completion shading, journal notes, monthly stats
- Insights over 2 weeks, 30 or 90 days: daily consistency, skin vs. stress over time, average skin by stress / sleep / routine completion, most noted concerns, per-product consistency

**Account**
- Register, login, logout (hashed passwords, httpOnly session cookie)
- Name, time zone (decides when your day starts), password change
- Light, dark or match device
- Export history as CSV or a full JSON backup
- Installable on your phone's home screen (web app manifest)

## Tech Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Prisma ORM
- MySQL
- Zod validation
- React Hook Form
- dnd-kit (drag and drop)
- Sonner toasts
- Bricolage Grotesque (self-hosted via Fontsource) and Lucide icons

## Project Structure

```text
prisma/
  schema.prisma
  seed.ts
  migrations/
src/
  app/
    (auth)/
    (app)/
    api/
  components/
  lib/
```

## Local Setup

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
DATABASE_URL="mysql://root:password@localhost:3306/skincare_tracker"
JWT_SECRET="replace-with-long-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Run Locally

1. Make sure MySQL is running and your `.env` is configured.
2. From the project root, run:

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run build
npm run dev
```

3. Open http://localhost:3000

### Updating an existing install

```bash
npm install
npm run prisma:migrate
npm run dev
```

The migration only adds columns and tables, so existing products, routines and history are kept.
Don't re-run the seed on an account you really use: it resets the demo account's products, routines and history.
After updating, set your time zone in Settings so your day starts at your own midnight.

Demo account created by seed:

- Email: demo@skincare.local
- Password: demo1234

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run local dev server |
| `npm run build` | Production build |
| `npm run start` | Run built app |
| `npm run lint` | Run ESLint |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run Prisma migration in dev |
| `npm run prisma:seed` | Seed demo data |

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Get current user |
| GET/POST | /api/products | List or create products |
| GET/PATCH/DELETE | /api/products/:id | Get, update, or delete a product |
| GET/POST | /api/routines | List or create routines |
| GET/PATCH/DELETE | /api/routines/:id | Get, update, or delete a routine |
| POST | /api/routines/:id/items/reorder | Reorder routine steps |
| GET/PATCH | /api/daily/:date | Get or update a daily log |
| POST | /api/daily/:date/toggle | Toggle a step completion state |
| GET | /api/dashboard | Dashboard summary data |
| POST | /api/upload | Upload a product image |
| GET | /api/export/history | Export history as CSV |

## Notes

- Uploaded product images are stored in `public/uploads`, and the image path is saved in the database.
- Old daily logs remain immutable snapshots. If routines change later, past entries stay as originally recorded.
- Prisma client generation on Windows can fail if the Next.js dev server is running and locking Prisma files. If that happens, stop the dev server, run `npm run prisma:generate`, then restart the server.
