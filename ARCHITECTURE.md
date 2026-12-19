# PrelimsAudit — Architecture & Developer Reference

> **UPSC Prelims Behavioral & Elimination Diagnostic Platform**  
> Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (Auth + PostgreSQL + `pgvector` + RLS), Razorpay (HMAC-SHA256 Server-Verified Checkout & Webhooks), Recharts, and Zod.

---

## 1. Folder Structure

```text
upsc_project/
├── middleware.ts                         # Supabase SSR cookie session refresher (auto no-op in Local Demo Mode)
├── app/
│   ├── layout.tsx                        # Root dark slate-indigo shell, Geist Sans/Mono fonts, SEO metadata
│   ├── globals.css                       # Dark-mode root tokens, tabular-nums utility, smooth scroll
│   ├── page.tsx                          # Commercial landing page, Hero Telemetry Snapshot, Pillars, Test Hub, Pricing
│   ├── login/
│   │   └── page.tsx                      # Supabase Google OAuth + Magic Link + Email/Password + Local Demo Mode
│   ├── auth/
│   │   └── callback/route.ts             # OAuth & Magic Link PKCE code-to-session exchange route
│   ├── pricing/
│   │   └── page.tsx                      # Full-page ₹499 GS-1 vs ₹699 Complete GS-1+CSAT checkout + Free/Pro comparison
│   ├── quiz/[id]/
│   │   └── page.tsx                      # Exam-grade Interactive Quiz Player route (?mode=exam | ?mode=practice)
│   ├── report/[attemptId]/
│   │   └── page.tsx                      # Full Post-Mortem Behavioral Diagnostic Report Dashboard (also supports /report/demo)
│   ├── mistake-vault/
│   │   └── page.tsx                      # Pro-gated Personal Error Notebook grouped by Subject, concept_cluster, & Mistake Category
│   └── api/
│       ├── coupons/validate/route.ts     # Server-side coupon validation (e.g., EARLY100) returning discounted paise pricing
│       └── payments/
│           ├── create-order/route.ts     # Auth-checked Razorpay order creation + canonical pricing + CREATED payment ledger
│           ├── verify/route.ts           # HMAC-SHA256 (crypto.timingSafeEqual) payment verification + service-role Pro activation
│           └── webhook/route.ts          # Backup Razorpay webhook (x-razorpay-signature) handling payment.captured & payment.failed
├── components/
│   ├── TestHub.tsx                       # Client 5-tab Test Hub (Exam/Practice launchers, free quota indicator, UpgradeModal trigger)
│   ├── PricingSection.tsx                # Landing-page ₹499 GS_PRO vs ₹699 COMPLETE_PRO cards wired to live Razorpay Checkout
│   ├── auth/
│   │   └── AuthHeaderActions.tsx         # Navbar Account / Plan Tier badge & Sign In shortcut
│   ├── billing/
│   │   └── UpgradeModal.tsx              # High-converting Paywall Modal with personalized leak hook, coupons, & Razorpay Checkout
│   ├── quiz/
│   │   ├── QuizSessionLoader.tsx         # Client quiz hydrator + entitlement gate (`evaluateQuizAccess`) + UpgradeModal
│   │   ├── QuizPlayer.tsx                # 2-column desktop / mobile-first thumb-bar exam player orchestrator
│   │   ├── QuizHeader.tsx                # Sticky distraction-free exam bar, strict countdown clock, mobile drawer trigger
│   │   ├── StatementTracker.tsx          # Statement-level clickable cards with 1-tap ✓ True / ✕ False / ? Doubt pills
│   │   ├── OptionEliminator.tsx          # 50-50 strike-out engine (strikethrough lock + "50-50 Mode Active" badge)
│   │   ├── ConfidenceSelector.tsx        # 1-tap Confidence Calibration pills (100% Sure / 50-50 / Blind Guess)
│   │   ├── PracticeRevealPanel.tsx       # Practice post-check reveal: selection_tier, traps, explanation, parent_pyq_id badge
│   │   ├── TrapHighlighter.tsx           # Inline red trap_keywords highlighter for stems and statements
│   │   ├── QuestionPalette.tsx           # Desktop right-rail & mobile collapsible palette (Answered / Review / Skipped / 50-50)
│   │   └── SubmitConfirmModal.tsx        # Final submission summary & confirmation modal
│   └── report/
│       ├── MarksLostChart.tsx            # Recharts Donut/Bar Marks Lost Audit + 8-Factor Priority Breakdown
│       ├── ShareScoreCard.tsx            # HTML5 Canvas PNG generator for Telegram-shareable "Prelims Reality Check" card
│       ├── QuestionReviewSection.tsx     # Filterable trap-highlighted clickstream replay & parent PYQ lineage viewer
│       └── FixLeaksUpgradeModal.tsx      # Thin report wrapper around `components/billing/UpgradeModal.tsx`
├── hooks/
│   └── useQuestionTelemetry.ts           # Millisecond revisit timer, first_click_ms, statement marks, option switches, sessionStorage
├── data/
│   └── seed_data.ts                      # 15 typed UPSC questions + 6 quizzes + coupons (EARLY100, PRELIMS100, EARLYBIRD) + demo report
├── lib/
│   ├── supabaseClient.ts                 # Safe Supabase browser client + seed_data/localStorage fallback + trial counter increments
│   ├── supabaseServer.ts                 # Server-only SSR client (`cookies()`) + service-role Admin client restricted to API routes
│   ├── accessControl.ts                  # Central entitlement engine (`canAccessQuiz(profile, quiz)`, trial quotas, plan pricing paise)
│   ├── paymentFulfillment.ts             # Constant-time HMAC-SHA256 verifier + idempotent service-role fulfillment (`verify` + `webhook`)
│   ├── razorpayCheckout.ts               # Dynamic Razorpay Checkout v1 script loader & client order/verify orchestrator
│   ├── diagnosticEngine.ts               # Pure deterministic UPSC scoring, Selection Audit, 8-Factor Mistake Classifier, 3-Bucket Split
│   ├── weeklyAnalyzer.ts                 # Week-over-week deltas + deterministic Root-Cause decision tree + positive-win generator
│   ├── fixMyLeaksGenerator.ts            # 60/40 personalized 15-question FIX_MY_LEAKS quiz planner + persistence
│   ├── weeklyDemo.ts                     # Synthetic 3-week history for demo previews
│   ├── emailTemplates/weeklyPulseEmail.ts # Responsive HTML/text Sunday Pulse email
│   └── attemptStore.ts                   # Diagnostic engine wiring, dual-write repository, Mistake Vault, Fix-My-Leaks, & leak hooks
├── supabase/
│   └── schema.sql                        # Complete Postgres schema, pgvector HNSW index, triggers, and strict RLS policies
├── types/
│   └── diagnostic.ts                     # Strongly-typed domain enums, JSONB payload types, and DB table interfaces
├── .env.example                          # Full env variable template (Supabase, Razorpay, Resend, CRON_SECRET)
├── ARCHITECTURE.md                       # This document
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 2. Database Schema & RLS Security Model (`supabase/schema.sql`)

All tables enable Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).

| Table | Purpose | RLS & Security Policy |
| :--- | :--- | :--- |
| `profiles` | 1:1 user profile (`auth.users`), trial counters, `plan_tier`, `is_pro` | Users can `SELECT` own row and update safe fields (`full_name`, `email_opt_in`, `free_full_mocks_used`, `free_mini_drills_used`). **`is_pro` and `plan_tier` are triple-locked** via column `REVOKE UPDATE`, `BEFORE UPDATE` trigger (`guard_profile_entitlements`), and RLS `WITH CHECK` — modifiable **only** by `service_role`. |
| `questions` | UPSC GS-1 & CSAT question bank with `parent_pyq_id`, `selection_tier`, `trap_keywords`, and `embedding vector(1536)` | `SELECT` allowed for questions in `is_free_trial = true` quizzes or users with matching `is_pro` + `plan_tier` (`GS_PRO` → `GS_1`; `COMPLETE_PRO` → all). Writes restricted to `service_role`. |
| `quizzes` | Pre-assembled tests across 6 tiers (`FULL_MOCK`, `PYQ_ARCHIVE`, `MINI_DRILL`, `MODULE_TEST`, `WEEKLY_CA`, `FIX_MY_LEAKS`) | Public catalog `SELECT` (`anon`, `authenticated`) so locked/trial badges render in Test Hub. Writes restricted to `service_role`. |
| `attempts` | Attempt header, net vs potential score, and `diagnostic_summary` JSONB | Strictly user-owned (`auth.uid() = user_id`) for `SELECT`, `INSERT`, `UPDATE`. |
| `question_telemetry` | Per-question clickstream: `time_spent_ms`, `first_click_ms`, `statement_marks`, `eliminated_options`, `option_switch_history`, `confidence_tag`, `mistake_category`, `selection_verdict` | Scoped via `EXISTS` check against parent `attempts.user_id = auth.uid()`. Unique constraint on `(attempt_id, question_id)`. |
| `payments` | Razorpay order ledger (`amount_paise`, `plan_tier`, `coupon_code`, `status`) | Users can `SELECT` own receipts only. Only `service_role` inserts `CREATED` orders and transitions to `PAID` after HMAC verification. |
| `coupons` | Promo codes (`discount_percent`, `max_uses`, `used_count`, `active`) | Zero direct client policies (prevents scraping); validated server-side via `service_role` in `/api/coupons/validate` and `/api/payments/create-order`. |
| `weekly_reports` | Sunday Root-Cause Coaching email snapshots & recommended drill ID | Users can `SELECT` own reports; populated by `service_role` cron worker. |

### Indexes & Vector Search
- `idx_questions_embedding_hnsw` (`hnsw (embedding vector_cosine_ops)`) powers semantic deduplication and PYQ concept-cluster retrieval.
- GIN indexes on `questions.trap_keywords`, `questions.peripheral_angles`, and `quizzes.question_ids`.
- Composite B-tree indexes on `(paper_type, source_type)`, `(subject, module_name)`, `(user_id, started_at desc)`, and `(attempt_id, question_order)`.

---

## 3. Authentication, Freemium Access Control & Server-Verified Monetization

### 3.1 Authentication (`app/login/page.tsx`, `app/auth/callback/route.ts`, `lib/supabaseServer.ts`)
- **Supported Flows**: Supabase Google OAuth, Email Magic Link (`signInWithOtp`), and Email + Password (Sign In & Create Account).
- **SSR & Middleware**: `middleware.ts` refreshes auth session cookies cleanly on navigation; `app/auth/callback/route.ts` exchanges PKCE codes for session cookies and sanitizes `next` redirects against open redirects.
- **Local Demo Mode**: When `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent, `/login` presents a clean **"Continue in Local Demo Mode"** path powered by `data/seed_data.ts` + `localStorage`.
- **Service-Role Isolation**: `createSupabaseAdminClient()` in `lib/supabaseServer.ts` enforces a runtime server guard (`typeof window !== 'undefined'` throws) and is imported strictly by server API routes.

### 3.2 Central Access Control (`lib/accessControl.ts`)
All gating uses `canAccessQuiz(profile, quiz)` and `evaluateQuizAccess(profile, quiz)`:
- **Free Tier (`FREE`)**:
  - `1 Full-Length / Diagnostic Mock` (`free_full_mocks_used < 1`) + `2 Mini Drills` (`free_mini_drills_used < 2`) free on `is_free_trial` GS-1 quizzes.
  - **100% Unlocked Post-Mortem Reports** (`canAccessPostMortemReport` is always `true`).
  - Free trial counters increment automatically upon quiz submission (`incrementFreeTrialCounter`).
- **GS-1 Prelims Pass (`GS_PRO` — ₹499 / `49900` paise)**:
  - Unlocks unlimited GS-1 Full Mocks, 15-Yr PYQ Archive, Around-PYQ Static Drills, Module Tests, Weekly CA, Fix-My-Leaks quizzes, Mistake Vault (`canAccessMistakeVault`), and Sunday Weekly Coaching Emails.
- **Complete GS-1 + CSAT Pass (`COMPLETE_PRO` — ₹699 / `69900` paise)**:
  - Everything in `GS_PRO` plus all `CSAT` Paper-II quizzes and diagnostics (`canAccessCsat`).

### 3.3 Razorpay Server-Verified Checkout & Webhook Architecture
1. **`POST /api/coupons/validate`**: Validates coupon code (e.g., `EARLY100` for 20% off) against `coupons` via `service_role` (with local demo fallback to `SEED_COUPONS`) and returns server-computed prices in paise for `GS_PRO` and `COMPLETE_PRO`.
2. **`POST /api/payments/create-order`**:
   - Authenticates user via SSR cookies (`getServerAuthContext()`).
   - Computes authoritative price server-side (`GS_PRO` = `49900` paise, `COMPLETE_PRO` = `69900` paise) and applies validated coupon discount server-side.
   - Creates Razorpay order via the official `razorpay` Node SDK and records a `'CREATED'` row in `public.payments`.
   - Returns `{ orderId, amount, currency, keyId }`.
3. **`POST /api/payments/verify`**:
   - Verifies HMAC-SHA256 signature of `${razorpay_order_id}|${razorpay_payment_id}` with `RAZORPAY_KEY_SECRET` using `crypto.timingSafeEqual`.
   - On valid signature, calls `fulfillVerifiedPayment()` (`lib/paymentFulfillment.ts`), which atomically transitions `payments.status` from `'CREATED'` → `'PAID'`, increments `coupons.used_count` exactly once, and updates `profiles.is_pro = true` & `profiles.plan_tier` via `service_role`.
4. **`POST /api/payments/webhook`**:
   - Verifies `x-razorpay-signature` over the raw request body using `RAZORPAY_WEBHOOK_SECRET` via `crypto.timingSafeEqual`.
   - Handles `payment.captured` through the same idempotent `fulfillVerifiedPayment()` helper (guaranteeing zero double-counting of coupon usage and reliable activation even if the user closes the browser mid-payment), and handles `payment.failed`.

---

## 4. Core Types & Deterministic Diagnostic Engine (`types/diagnostic.ts`, `lib/diagnosticEngine.ts`)

### 4.1 UPSC Scoring & Potential Score
- **GS-1 Scoring:** `+2.0` correct, `-0.66` wrong, `0` skipped (`+2.5` / `-0.83` for CSAT).
- **Potential Score:** `net_score` + non-double-counted marks recoverable by skipping `EGO_BOUNCER_TRAP`s (`+0.66`) and avoiding `KEYWORD_BLINDNESS` (`+2.66`) & `SECOND_GUESSING_TRAP` (`+2.66`), capped at `max_score`.

### 4.2 Question Selection Audit (`SelectionVerdict`)
- `BOUNCER` attempted with `0` eliminations & wrong → `EGO_BOUNCER_TRAP` (`-0.66` lost).
- `BOUNCER` skipped under `25,000ms` → `SMART_BOUNCER_SKIP` (`>= 25,000ms` → `SLOW_BOUNCER_SKIP`).
- `MUST_DO` skipped or wrong → `CUTOFF_LEAK_MISS`.
- `FIFTY_FIFTY` (or any question with `eliminated_options.length === 2`) → `FIFTY_FIFTY_WIN` vs `FIFTY_FIFTY_LOSS`, tracking `fifty_fifty_strike_rate`, `fifty_fifty_net_roi` (`wins * 2 - losses * 0.66`), and verdict (`KEEP_TAKING_RISKS` vs `TIGHTEN_ELIMINATION`).

### 4.3 8-Factor Mistake Classifier (`MistakeCategory`, strict priority 1 → 8)
1. `SECOND_GUESSING_TRAP`: `option_switch_history` shows prior selection of `correct_option` before switching to a wrong option.
2. `KEYWORD_BLINDNESS`: `trap_keywords.length > 0` AND `time_spent_ms < 18000` AND wrong.
3. `PAIR_COUNTING_ERROR`: `statements.length >= 2`, user marked statements, and statement-level marks contradict or fail to match the selected option.
4. `FIFTY_FIFTY_CONVERSION_FAIL`: `eliminated_options.length === 2` AND wrong.
5. `TIME_SINKHOLE`: a prior question in sequence took `> 150000ms` AND this question was rushed (`< 20000ms`) and wrong.
6. `LATE_TEST_FATIGUE`: question is in the last 30% of the quiz, `time_spent_ms` is `> 35%` faster than the user's first-half average, and wrong.
7. `BLIND_GUESS_PENALTY`: `eliminated_options.length === 0` AND `Object.keys(statement_marks).length === 0` AND wrong.
8. `CONCEPTUAL_GAP`: fallback for genuine knowledge gap.

### 4.4 3-Bucket Performance Split & Rote-PYQ Detection
- Separately calculates accuracy and net score across `PYQ_15YR`, `STATIC_AROUND_PYQ`, and `WEEKLY_CA`.
- Sets `pyq_memorization_warning = true` (`"Memorizing PYQs without mastering surrounding concepts"`) when `PYQ_15YR` accuracy is high (`>= 65%`) while `STATIC_AROUND_PYQ` accuracy is low (`<= 50%` or `>= 20%` lower).

---

## 4b. Weekly Root-Cause Coaching Engine

**Files:** `lib/weeklyAnalyzer.ts`, `lib/fixMyLeaksGenerator.ts`, `lib/emailTemplates/weeklyPulseEmail.ts`, `lib/weeklyDemo.ts`, `app/api/cron/weekly-report/route.ts`, `app/api/quizzes/fix-my-leaks/route.ts`, `app/weekly-reports/page.tsx`, `vercel.json`. Types: `WeeklyAnalysis`, `WeeklyWindowMetrics`, `WeeklyRootCause*` in `types/diagnostic.ts` (stored under `weekly_reports.summary_metrics.analysis`).

### Analyzer (`analyzeWeeklyPerformance`, pure; `analyzeUserWeek` loads from Supabase)
- Compares the last 7 days vs. the previous 7 days of submitted `attempts` (tiers `PYQ_ARCHIVE`, `MINI_DRILL`, `MODULE_TEST`, `FULL_MOCK`, `WEEKLY_CA`) joined to `question_telemetry` and `questions`.
- Deltas: net score (sum of attempt `net_score`), accuracy, 50-50 strike rate, Ego Bouncer trap count, average reading time; plus top 3 leaking `concept_cluster`s (by wrong count).
- Trend: `IMPROVING` (net delta >= +2, or >0 with accuracy +3pts), `DECLINING` (<= -2 or accuracy -3pts), else `STAGNANT` (also when no prior data).
- **Root-cause tree** runs when trend is not improving; first match wins: `PYQ_MEMORIZATION_TRAP` (PYQ_15YR > 70% & STATIC_AROUND_PYQ < 45%, min 5 attempts per bucket) → `SPEED_BLINDNESS` (avg read < 20s & >= 3 KEYWORD_BLINDNESS) → `BOUNCER_BLEED` (>= 4 EGO_BOUNCER_TRAP costing > 2.5 marks) → `SECOND_GUESS_LEAK` (>= 3 SECOND_GUESSING_TRAP) → `UNREVISED_CLUSTERS` (top-3 unrevised clusters > 55% of wrong answers, min 6 wrong; a cluster counts as revised if the latest answer there was correct) → `LOW_VOLUME` (< 30 questions) → fallback `CONCEPT_GAPS`.
- When improving, `buildWin` picks the habit with the largest marks-equivalent gain (bouncer discipline, first-instinct trust, careful reading, 50-50 strike rate, volume) for positive reinforcement.
- `habit_focus` is always set (root cause, else best matching rule, else `CONCEPT_GAPS`) and drives the quiz generator.

### Fix-My-Leaks Generator (`planFixMyLeaksQuestions` pure; `createFixMyLeaksQuizForUser` persists)
- 15 `GS_1` questions: 9 (60%) fresh `STATIC_AROUND_PYQ` / `WEEKLY_CA` from the worst clusters (round-robin, never-attempted first), 6 (40%) habit-matched: trap-keyword (`SPEED_BLINDNESS`), `BOUNCER` (`BOUNCER_BLEED`), `FIFTY_FIFTY` (`SECOND_GUESS_LEAK`), static 50-50/trap (`PYQ_MEMORIZATION_TRAP`), any trap/50-50/bouncer otherwise. Buckets are interleaved 3:2 and topped up from the pool when short.
- Inserted into `quizzes` (`quiz_tier = 'FIX_MY_LEAKS'`, service role); URL is `/quiz/[id]?mode=practice`.

### Weekly Cron & Email
- `GET|POST /api/cron/weekly-report` requires `Authorization: Bearer ${CRON_SECRET}` (constant-time compare; 401 if unset). Pages through `profiles` where `is_pro` and `email_opt_in`; per user: analyze → generate quiz → render responsive HTML (score box, root cause or biggest win, top 3 clusters, CTA "Start My 15-Question Fix-My-Leaks Quiz") → send via Resend → upsert `weekly_reports` (`unique(user_id, week_start, week_end)`; rows already emailed are skipped, so retries are idempotent). One user's failure never blocks the batch.
- Env: `RESEND_API_KEY`, `CRON_SECRET`, optional `RESEND_FROM_EMAIL`, `NEXT_PUBLIC_APP_URL`.

---

## 5. Routes & Planned Extension Map

### Implemented
- `/` (`app/page.tsx`) — Commercial landing page, Behavioral Diagnostic Preview, 5-Tab Interactive Test Hub, Sunday Coaching preview, and live Razorpay Pricing Section.
- `/login` (`app/login/page.tsx`) & `/auth/callback` (`app/auth/callback/route.ts`) — Supabase Google OAuth, Magic Link, Email/Password, and Local Demo Mode.
- `/pricing` (`app/pricing/page.tsx`) — Dedicated high-converting pricing & comparison page with server-verified coupons (`EARLY100`) and Razorpay Checkout.
- `/quiz/[id]` (`app/quiz/[id]/page.tsx`) — Full distraction-free UPSC Prelims exam player (`?mode=exam` and `?mode=practice`) gated via `evaluateQuizAccess()`.
- `/report/[attemptId]` (`app/report/[attemptId]/page.tsx`) — 100% unlocked Post-Mortem Diagnostic Dashboard with Hero Reality Check, Marks Lost Audit, 8-Factor Mistake Classifier, 50-50 Battleground, Selection Discipline, 3-Bucket Split, Shareable PNG Card, Question Review, and Pro-gated `"Fix My Leaks"` launcher (`UpgradeModal`).
- `/mistake-vault` (`app/mistake-vault/page.tsx`) — Pro-gated personal Error Notebook with free-user teaser & `UpgradeModal` trigger.
- `/api/coupons/validate`, `/api/payments/create-order`, `/api/payments/verify`, `/api/payments/webhook` — Complete server-verified Razorpay billing pipeline.

- `/weekly-reports` (`app/weekly-reports/page.tsx`) — Weekly Root-Cause history (reads own `weekly_reports` via RLS; falls back to a synthetic 3-week preview from `lib/weeklyDemo.ts` in Local Demo Mode) with the 1-click Fix-My-Leaks launcher.
- `POST /api/quizzes/fix-my-leaks` — Auth + `is_pro` gated; runs the weekly analyzer, builds a 15-question `FIX_MY_LEAKS` quiz (service-role insert into `quizzes`) and returns `{ url: "/quiz/[id]?mode=practice" }`.
- `GET|POST /api/cron/weekly-report` — Vercel Cron (`vercel.json`, `30 14 * * 0` UTC = Sunday 8:00 PM IST), secured by `Authorization: Bearer ${CRON_SECRET}`.

### Recommended Next Routes (Subsequent Chats)
- `/admin/content` — Internal PYQ ingestion, `pgvector` embedding generator, and Around-PYQ satellite authoring pipeline.
