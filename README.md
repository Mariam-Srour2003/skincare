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
- Morning and night checklist: tap to tick a step, **Skip** a step on days your skin is irritated (it doesn't count as a miss), or **Mark all done**
- Progress ring, current and best streak, 30-day completion, and a 7-day strip
- 5-second skin check-in (skin, mood, stress)
- Alerts for products that are expiring or expired, and for routines that mix ingredients that often irritate
- Setup steps for new accounts

**Routines**
- Morning and night routines: an "every day" routine plus routines for specific weekdays (e.g. exfoliation on Tue/Sat)
- A weekly overview showing which routine runs on each day
- Reorder steps by dragging or with the up/down arrows (easier on a phone); duplicate a routine
- Live warnings while you build a routine, e.g. retinoid + AHA/BHA, retinoid in the morning, no sunscreen in the morning, sunscreen at night, steps in an unusual order, paused or expired products
- Clashes are blocked: two routines can't claim the same day, and there's only one every-day routine per period
- Editing a routine applies from today on; past days keep what you actually did

**Products**
- Photo, type, morning/night use, notes, in use / paused
- Paste the ingredient list and the app detects actives (retinoids, acids, vitamin C, niacinamide, SPF…), or pick them yourself
- Opened date + period-after-opening (the "12M" jar symbol) + printed expiry → shows a "use by" date
- Deleting is safe: blocked while the product is in a routine, and a product with history is archived (restorable) instead of erased

**Journal & progress**
- Daily journal: skin, mood and stress (1–5), sleep, water, concerns (breakouts, redness…), notes
- Private progress photos (stored outside `public/`, only visible to you) with side-by-side before/after comparison
- Trends chart of skin, stress and routine completion over 30 days / 90 days / 1 year
- Insights from your own logs, e.g. "skin averaged 4.4/5 after 7+ hours of sleep vs 2.8/5 with less"
- Calendar with month navigation, colored by completion, plus a skin face and photo marker for each day

**Everything else**
- Timezone-aware: "today" is your own day, picked up from your device
- Reminders: set morning and night times, then add them to your phone's calendar (`.ics` file with daily alarms)
- Installable on your phone's home screen (PWA), with an offline page
- Light / dark / auto theme, CSV export (steps + journal), change password

## Tech Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Prisma ORM
- MySQL
- Zod validation
- React Hook Form
- dnd-kit (drag and drop)
- Sonner toasts
- lucide-react icons, self-hosted fonts (@fontsource)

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
npx prisma migrate dev      # applies all migrations, including the new one
npm run prisma:seed         # optional: demo data
npm run dev
```

3. Open http://localhost:3000

Demo account created by seed:

- Email: demo@skincare.local
- Password: demo1234

### Upgrading an existing database

`npx prisma migrate dev` applies `20261216120000_journal_photos_product_details`. It only **adds** columns and a table (plus widens `DailyLogItem.plannedNote` to TEXT), so your existing products, routines and history are kept. On first sign-in, your account's timezone is set from your device.

### Using it on your phone

- Open the app from your phone (same Wi-Fi: `http://<your-computer-ip>:3000`).
- To **install** it to your home screen and get the offline page, the browser requires HTTPS (or `localhost`). Over plain `http://` on your local network everything else still works; it just won't install. A quick way to get HTTPS is a tunnel such as `cloudflared tunnel --url http://localhost:3000`.
- Reminders: in **Settings → Reminders**, set your times, then tap **Add to my calendar** on your phone.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run local dev server |
| `npm run build` | Production build |
| `npm run start` | Run built app |
| `npm run lint` | Run ESLint |
| `npm test` | Unit tests (dates/timezones, streaks, ingredient conflicts, expiry, insights, validation) |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run Prisma migration in dev |
| `npm run prisma:seed` | Seed demo data |

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| POST | /api/auth/password | Change password |
| GET | /api/auth/me | Get current user |
| PATCH | /api/settings | Name, timezone, reminder times |
| GET/POST | /api/products | List or create products |
| GET/PATCH/DELETE | /api/products/:id | Get, update, or delete (or archive) a product |
| GET/POST | /api/routines | List or create routines |
| GET/PATCH/DELETE | /api/routines/:id | Get, update (new version), or delete a routine |
| POST | /api/routines/:id/items/reorder | Reorder routine steps |
| POST | /api/routines/:id/duplicate | Copy a routine |
| GET/PATCH | /api/daily/:date | Get a day's checklist / save its journal |
| POST | /api/daily/:date/toggle | Mark a step done, not done, or skipped |
| POST | /api/daily/:date/complete-all | Tick a whole morning or night routine |
| GET | /api/dashboard | Dashboard summary data |
| GET/POST | /api/photos | List / upload private progress photos |
| DELETE | /api/photos/:id | Delete a photo |
| GET | /api/photos/:id/image | Serve a photo (owner only) |
| POST | /api/upload | Upload a product image |
| GET | /api/reminders/calendar | Reminder calendar (.ics) |
| GET | /api/export/history | Export history as CSV |

## Notes

- Product images go in `public/uploads`. Progress photos go in `storage/photos/<userId>/` (git-ignored and never publicly served). Back up `storage/` if you care about your photos.
- Uploads are checked by their actual file contents (JPEG/PNG/WebP/GIF), not by the file name.
- Past daily logs are frozen snapshots. Editing a routine creates a new version and only affects today onward.
- Ingredient warnings are general guidance, not medical advice — a dermatologist's instructions come first.
- Prisma client generation on Windows can fail if the Next.js dev server is running and locking Prisma files. If that happens, stop the dev server, run `npm run prisma:generate`, then restart the server.
