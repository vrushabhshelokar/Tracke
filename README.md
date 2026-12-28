# Tracke

A minimal, **100% manual** personal expense and savings **Progressive Web App (PWA)** built with **React, Vite, TypeScript, Tailwind CSS v4, Dexie, and Supabase** — designed to help track spending, savings, and progress toward a **MacBook (`₹1,00,000`) goal** from a single account pool.

---

## Features

- **100% Manual — Zero Automation**
  - Every `Saved`, `Spent`, and `Salary / Income` entry is added manually.
  - **Salary defaults to `₹0`** unless manually logged.
  - Every entry includes a dedicated **Info about this money** text box.
- **Single Account Pool with Two Separate Meters**
  - **MacBook Goal Meter (`₹1,00,000` default, editable):** Net progress (`Saved + Salary − Spent`) with `25% / 50% / 75% / 100%` milestones. Since all money is in one pool, spending automatically reduces this meter too.
  - **Overall Account Meter:** Shows available balance, total In vs. Out, and a split **Kept vs. Spent** bar.
- **Privacy First**
  - All rupee amounts, percentages, and bar fills start **hidden (`₹••••` / `••%`)** on load until you tap **Show** in the header.
  - Optional **4-digit mobile PIN lock** (stored locally as a SHA-256 hash — never uploaded to Supabase).
- **Offline-First PWA**
  - Built with `vite-plugin-pwa` (installable on mobile & desktop).
  - Uses **Dexie (IndexedDB)** for instant local saves and an idempotent background sync queue that flushes automatically when back online.
- **Invite-Only Auth & Strict RLS**
  - Sign-in only UI (`AuthScreen.tsx`) — designed to pair with Supabase's **"Allow new users to sign up" = OFF** setting so only admin-created/invited accounts can access the app.
  - Row Level Security (RLS) isolates every user's data in PostgreSQL.
- **3-Person Live Shared Expense Splitter (`Split` tab)**
  - Completely separate section — **does not affect your MacBook or Overall meters**.
  - Link the **2 other real Supabase login users** by entering their emails inside the Split group editor — everyone sees the **exact same live group** via **Supabase Realtime**.
  - Personal `transactions`, `budgets`, and goals stay strictly private to each user.
  - Supports **Equal split (`÷3`)** and **Custom exact amounts** per person, with an info box on every bill.
  - Simplified **Who Owes Whom** summary with one-tap **Settle Up**, full split history, privacy masking (`₹••••`), offline storage, and Supabase sync (`split_groups`, `split_expenses`).
- **Reports, Budgets & Backups**
  - Simple **Weekly & Monthly Saving Reports** with category spending breakdowns.
  - Monthly category budgets with progress bars and overspend warnings.
  - One-tap **CSV** and **JSON** export backups.
- **Theme Support**
  - Dark obsidian theme (default) and clean light theme toggle.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 6, TypeScript |
| Styling | Tailwind CSS v4, Lucide Icons, Plus Jakarta Sans & Inter |
| Offline Storage | Dexie (IndexedDB) + Background Sync Queue |
| PWA | `vite-plugin-pwa` (Workbox service worker + manifest) |
| Backend / Auth | Supabase (PostgreSQL, Auth, Row Level Security) |

---

## Project Structure

```text
Tracke/
├── public/
│   └── icon.svg                  # App / PWA icon
├── supabase/
│   └── schema.sql                # PostgreSQL tables & RLS policies
├── src/
│   ├── components/
│   │   ├── AuthScreen.tsx        # Invite-only Supabase sign-in screen
│   │   ├── BudgetsView.tsx       # Monthly category budget limits
│   │   ├── EntryModal.tsx        # Quick manual entry bottom sheet
│   │   ├── HistoryView.tsx       # Searchable, day-grouped history
│   │   ├── HomeView.tsx          # MacBook Goal & Overall meters
│   │   ├── PinLock.tsx           # Optional 4-digit local PIN lock
│   │   ├── ReportsView.tsx       # Weekly & Monthly reports + exports
│   │   ├── SettingsView.tsx      # Goal, PIN, theme, sync & backups
│   │   └── TransactionRow.tsx    # Individual entry row
│   ├── lib/
│   │   ├── db.ts                 # Dexie IndexedDB schema
│   │   ├── format.ts             # INR formatting, dates, PIN hash, totals
│   │   ├── supabase.ts           # Supabase client bootstrap
│   │   └── sync.ts               # Offline queue flush & cloud pull
│   ├── App.tsx                   # App shell, state, nav & sync hooks
│   ├── index.css                 # Tailwind v4 & design tokens
│   ├── main.tsx                  # React entry point
│   └── types.ts                  # Shared TypeScript types
├── .env.example                  # Environment variable template
├── demo.html                     # Standalone interactive mock demo
├── SPEC.md                       # Feature & product specification
└── vite.config.ts                # Vite + Tailwind + PWA config
```

---

## Getting Started

### 1. Install Dependencies

```bash
cd Tracke
npm install
```

### 2. Run Locally (Offline Mode)

Tracke runs right out of the box in **local offline-first mode** even before adding Supabase keys:

```bash
npm run dev
```

---

## Supabase Setup (Cloud Sync & Auth)

### 1. Run the Database Schema
1. Open your **Supabase Dashboard → SQL Editor → New query**.
2. Copy and paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Click **Run** (`Ctrl + Enter`). This creates:
   - `public.transactions`
   - `public.budgets`
   - `public.user_settings`
   - `public.split_groups`
   - `public.split_expenses`
   - `public.split_settings`
   with strict **Row Level Security (RLS)** enabled on every table.

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials from **Project Settings → API**:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Restart `npm run dev` after creating or editing `.env`.

### 3. Lock Down Sign-Ups (Invite-Only / Admin Approval)
To prevent unauthorized sign-ups on the Supabase free tier:
1. Go to **Supabase Dashboard → Authentication → Sign In / Providers** (or **Settings**).
2. Toggle **OFF** **"Allow new users to sign up"** and click **Save**.
3. To approve a new user, go to **Authentication → Users → Add user** and either:
   - **Invite user** by email, or
   - **Create new user** directly with **Auto Confirm User** enabled.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build production PWA bundle to `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Deployment

When deploying to Vercel, Netlify, or Cloudflare Pages:
1. Set the root directory to `Tracke`.
2. Build command: `npm run build` | Output directory: `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in your host dashboard.
4. Make sure public sign-ups remain **OFF** in Supabase.

---

## Notes

- **INR Formatting:** All amounts use Indian locale formatting (`en-IN`, e.g. `₹1,25,000`).
- **Backups:** Export your full data anytime from **Reports** or **Settings** as CSV or JSON.
- **Interactive Demo:** Open [`demo.html`](./demo.html) directly in a browser to preview the UI with sample data.
