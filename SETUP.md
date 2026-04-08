# Ritual — Setup Guide

Complete walkthrough: Supabase → Google OAuth → Vercel deployment.

---

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in (or create a free account).
2. Click **New project**.
3. Fill in:
   - **Name**: `habit-tracker` (or anything you like)
   - **Database Password**: choose a strong password and save it somewhere
   - **Region**: pick the one closest to you
4. Click **Create new project** and wait ~2 minutes for it to provision.

---

## 2. Run the Database Schema

1. In your Supabase dashboard, click **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Copy the entire contents of `supabase/schema.sql` from this repo.
4. Paste it into the editor and click **Run** (or press `Ctrl+Enter`).
5. You should see "Success. No rows returned" — that means all tables, RLS policies, and triggers were created.

> **Verify it worked:** Go to **Table Editor** — you should see `profiles` and `daily_logs` tables.

---

## 3. Enable Google OAuth in Supabase

### A. Create a Google OAuth app

1. Go to [console.cloud.google.com](https://console.cloud.google.com).
2. Create a new project (or select an existing one).
3. In the left menu go to **APIs & Services → Credentials**.
4. Click **+ Create Credentials → OAuth client ID**.
5. If prompted, configure the OAuth consent screen first:
   - User Type: **External**
   - App name: `Ritual Habit Tracker`
   - Add your email as a test user
   - Save and continue through the steps
6. Back at Create OAuth client ID:
   - Application type: **Web application**
   - Name: `Ritual`
   - **Authorized JavaScript origins**: add `https://your-project-ref.supabase.co`
   - **Authorized redirect URIs**: add `https://your-project-ref.supabase.co/auth/v1/callback`
   - Replace `your-project-ref` with your actual Supabase project reference (found in Settings → General)
7. Click **Create** — copy the **Client ID** and **Client Secret**.

### B. Add Google provider to Supabase

1. In Supabase dashboard, go to **Authentication → Providers**.
2. Find **Google** and toggle it on.
3. Paste in your **Client ID** and **Client Secret**.
4. Click **Save**.

---

## 4. Get Your Supabase API Keys

1. In Supabase dashboard, go to **Settings → API**.
2. Copy:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **anon / public** key (under "Project API keys")

---

## 5. Local Development

1. Clone/download this repo and install dependencies:
   ```bash
   npm install
   ```

2. Create your local environment file:
   ```bash
   cp .env.local.example .env.local
   ```

3. Edit `.env.local` and fill in your values:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

> **For local Google OAuth to work**, also add `http://localhost:3000` to:
> - Google Cloud Console → Authorized JavaScript origins
> - Google Cloud Console → Authorized redirect URIs: `http://localhost:3000/auth/callback`
> - Supabase → Authentication → URL Configuration → Add `http://localhost:3000` to Redirect URLs

---

## 6. Deploy to Vercel

### A. Push to GitHub

```bash
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/habit-tracker.git
git push -u origin main
```

### B. Import to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in.
2. Click **Add New → Project**.
3. Import your GitHub repository.
4. Vercel will auto-detect it as a Next.js project. Leave the build settings as defaults.
5. Under **Environment Variables**, add:

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://your-project-ref.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `your-anon-key` |
   | `NEXT_PUBLIC_SITE_URL` | `https://your-app.vercel.app` *(fill after first deploy)* |

6. Click **Deploy**.

### C. After first deploy

1. Copy your Vercel production URL (e.g. `https://habit-tracker-abc.vercel.app`).
2. Go back to Vercel project → **Settings → Environment Variables** and update `NEXT_PUBLIC_SITE_URL` to your production URL.
3. In Google Cloud Console, add your Vercel URL to:
   - Authorized JavaScript origins: `https://habit-tracker-abc.vercel.app`
   - Authorized redirect URIs: `https://your-project-ref.supabase.co/auth/v1/callback` *(already added, no change needed)*
4. In Supabase → **Authentication → URL Configuration**:
   - Add `https://habit-tracker-abc.vercel.app` to **Redirect URLs**
5. Trigger a new Vercel deployment (Settings → Deployments → Redeploy) to pick up the updated env var.

---

## 7. Supabase Auth Redirect URLs (Summary)

In Supabase → Authentication → URL Configuration, your **Redirect URLs** list should include:

```
http://localhost:3000/**
https://your-app.vercel.app/**
```

The `/**` wildcard covers the `/auth/callback` path and any future routes.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Invalid redirect URI" on sign in | Add the correct callback URL to both Google Cloud Console and Supabase redirect URLs |
| White screen after sign in | Check that `NEXT_PUBLIC_SITE_URL` is set correctly |
| "relation profiles does not exist" | Re-run `supabase/schema.sql` in the SQL Editor |
| Score shows 0 always | Make sure your profile has `bmr`, `target_daily_calories`, and `target_daily_protein` set |
| Google OAuth button does nothing | Check browser console for errors; verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are correct |

---

## Architecture Overview

```
src/
├── app/
│   ├── auth/
│   │   ├── signin/page.tsx       # Google sign-in page
│   │   └── callback/route.ts     # OAuth callback handler
│   └── dashboard/
│       ├── page.tsx              # Today's check-in
│       ├── history/page.tsx      # Past dates with calendar
│       ├── progress/page.tsx     # Charts & analytics
│       └── profile/page.tsx     # Profile setup & edit
├── components/
│   ├── dashboard/
│   │   ├── DailyCheckIn.tsx      # Main daily logging form
│   │   ├── HistoryView.tsx       # Calendar + past log editor
│   │   ├── ProgressDashboard.tsx # Recharts analytics
│   │   └── ProfileForm.tsx       # Profile with live age
│   ├── layout/
│   │   ├── Sidebar.tsx           # Desktop nav
│   │   └── BottomNav.tsx         # Mobile tab bar
│   └── ui/                       # Reusable components
├── lib/
│   ├── calculations.ts           # Score, BMR, age, sleep logic
│   ├── utils.ts                  # cn(), formatDate(), etc.
│   └── supabase/                 # Client + server + middleware
└── types/index.ts                # TypeScript interfaces
```

## Scoring System

| Category | Points | Criteria |
|----------|--------|----------|
| Medication | 20 | 5 pts per pill × 4 |
| Hygiene | 20 | 5 each: teeth am, teeth pm, bath, redensyl |
| Nutrition | 25 | Weight entered (5), calories on target (10), protein (5), water (5) |
| Sleep | 20 | 7–9h = 20pts, 6–7h = 15, 5–6h = 10, <5h = 5 |
| Fitness | 15 | Any calories burned logged (5), positive deficit (10) |
| **Total** | **100** | Hair oil is logged but not scored |
