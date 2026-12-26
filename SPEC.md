# Tracke — Specification

A simple, personal **React + Vite + Supabase PWA Expense & Savings Tracker**.

## 1. Core Concept
No fancy or cluttered dashboards. Tracke focuses on fast, frictionless logging of money **Spent** and **Saved** (e.g. "Saved ₹1,000", "Saved ₹30", "Spent ₹120"), along with **Income** and **Transfers** across multiple accounts, and clear **Weekly & Monthly Saving Reports**.

## 2. Tech Stack
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend / Auth / DB:** Supabase (PostgreSQL + Auth + strict Row Level Security)
- **PWA & Offline-First:** `vite-plugin-pwa` + Dexie (IndexedDB local store & background sync queue)
- **Currency & Locale:** INR (`₹`) with Indian number formatting (`en-IN`, e.g. `₹1,25,000`)

## 3. Core Money Model
- **Single Account Pool:** All money belongs to **one single source/account**. Every spend reduces your available money, including your **MacBook** goal progress.
- **Transaction Types (100% Manual — No Automation):**
  - `spent` — money spent (reduces both Overall Balance and MacBook progress)
  - `saved` — money explicitly saved / set aside (e.g. "saved ₹30")
  - `income` — Salary / Income added manually (defaults to **₹0** if nothing is added in the period — never auto-filled)
- **Two Separate Meters:**
  - **MacBook Goal Meter:** Net progress (`Saved + Salary − Spent`) toward your `₹1,00,000` MacBook target, with `25% / 50% / 75% / 100%` milestones.
  - **Overall Meter:** Tracks overall inflows (`Saved + Salary`) vs. `Spent` and current Net Balance.
- **Privacy First (Hidden Amounts by Default):** All rupee amounts start **masked (`₹••••`)** on app load until the user taps the eye toggle button in the header.
- **Note / Info Field:** Every `spent`, `saved`, or `income` (salary) entry includes a dedicated **Info / Note text box** to write what the money was for.
- **Categories:** Customizable categories for spending, saving, and income.
- **Budgets:** Monthly category budgets with simple progress bars and overspend warnings.

## 4. Auth & Security
- Email + Password authentication via Supabase Auth.
- Strict Row Level Security (RLS) so every record is scoped to `auth.uid()`.
- Optional client-side App PIN lock on mobile for quick privacy.

## 5. Offline-First & Sync
- Client-generated UUIDs for every entity so offline writes sync idempotently to Supabase.
- Writes go immediately to IndexedDB (`Dexie`) and enqueue a sync mutation.
- Automatic background flush when connectivity returns, with a subtle online/sync status indicator.

## 6. Key Screens & UX
- **Layout:** Clean minimal dark-first theme (with light mode toggle), mobile-first bottom navigation:
  - `Home` — Simple summary (Total Spent, Total Saved, Net Balance, Account balances) + **MacBook Goal achievement progress bar** (`₹X / ₹1,00,000`) + quick **Spent** / **Saved** buttons + recent entries
  - `History` — Searchable/filterable transaction list grouped by day
  - `+` (Center FAB) — Fast bottom-sheet modal with numeric keypad, type switcher (`Spent` / `Saved` / `Income` / `Transfer`), recent categories, account selector, note, and instant save
  - `Reports` — Weekly & Monthly Saving Reports (Total Spent, Total Saved, Net Balance, simple breakdown by category)
  - `Budgets` — Monthly category budget limits, progress bars, and overspend warnings
  - `Settings` — Accounts, Categories, App PIN lock, Theme toggle, CSV/JSON Export, Sign out

## 7. Data Export
- One-tap **CSV** and **JSON** export for backups and spreadsheet analysis.
