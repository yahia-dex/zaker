# ذاكر (Zaker) — بنك أسئلة الثانوية العامة

A Progressive Web App for Egyptian Thanaweya Amma students: real past-exam practice questions, a ministry-book question bank with AI-generated answers, and a personal study assistant (Egyptian Arabic).

Live (عام / production): https://mahattat.pages.dev — Cloudflare Pages project `mahattat` + D1 database `mahattat-db`.
Preview: https://zaker-eg.pages.dev — Cloudflare Pages project `zaker-eg` + Turso database `zaker`.

Both projects deploy the SAME source tree (this repo). The worker picks its database from environment: if `TURSO_URL` is set it talks to Turso over HTTP, otherwise it uses the bound D1 database.

## Layout (main files)

- `index.html` — app shell; loads `zk.css` and `zk.js` with a `?v=` version (bump on every change; the service worker caches versioned assets cache-first).
- `zk.js` — the whole front end (SPA router, subjects path, exam mode, tools, question bank `/#/bank`, practice `/#/train/...`, assistant chat panel).
- `zk.css` — styles.
- `sw.js` — service worker: cache-first for `*.js?v=`/`*.css?v=`/fonts/images; pages revalidate in background; AI calls always go to network.
- `_worker.js` — the Cloudflare Pages Functions worker (all API routes, auth, AI provider chain, Turso/D1 shim). Compiled/bundled at deploy by wrangler (`--no-bundle` off for `_worker.js`; deploy command below).
- `_headers` — Pages headers.
- `curriculum.json`, `lessonmap.json`, `diffmap.json` — curriculum tree per subject, lesson grouping, difficulty mapping.
- `figures/`, `q2223v2/`, `questions/` — figure images and question assets referenced by items (`figures/...` paths in the DB).
- `katex/`, `fonts/`, `logo/` — vendored KaTeX (math rendering), fonts, brand assets.
- `manifest.webmanifest`, icons — PWA install.
- `zaker.apk` — Android wrapper download.
- `old.html`, `app.js`, `learn.js` — previous single-file app kept for reference (not linked from the current shell).
- `schema.sql` — full database schema (tables + views + indexes), no data.
- `privacy.html` — privacy page.

## API routes (all in `_worker.js`)

| Route | Method | What it does |
| --- | --- | --- |
| `/api/auth/google` `/api/auth/login` `/api/auth/register` `/api/logout` | POST | Auth (Google OAuth + email/password). Session cookie signed with `SESSION_SECRET`. |
| `/api/me` `/api/sync` | GET/POST | Account state and cross-device progress sync. |
| `/api/lessons?subject=` | GET | Per-lesson question counts using the same "servable" filter the practice flow applies (card counts must equal what practice serves). |
| `/api/questions?subject=&lesson=` | GET | Full question rows for a lesson (practice rounds). |
| `/api/mixed` `/api/pastcounts` | GET | Mixed round and past-exam counts. |
| `/api/q/:id` | GET | Single question. |
| `/api/bank?kind=book|exam&subject=` | GET | Question bank listing (paged). |
| `/api/bankcounts` | GET | Bank counts per subject/stream. |
| `/api/train?kind=book|exam&subject=` | GET | One-question-at-a-time practice feed (real questions + bank items). |
| `/api/answer?id=` | GET | Generate-and-store an AI answer for a bank item with no answer. Cached in the DB after first generation; quiet `{error:"no_answer"}` on failure. |
| `/api/chat` | POST | Personal study assistant chat (Egyptian Arabic, short replies). Knows the current question when given `qid`. Rate-limited: guest 12/day, signed-in 40/day (`ask_usage`). |
| `/api/ask` `/api/coach` `/api/why` `/api/voiceplan` `/api/start` | POST | Older assistant features (explain, why-wrong analysis, voice plan, first-step coach). Same provider chain. |
| `/api/config` | GET | Public config (Google client id). |

`/api/lessons`, `/api/questions`, `/api/mixed`, `/api/pastcounts` responses are cached in the worker for 30 minutes, keyed with a cache version (`CACHE_V` in `_worker.js`) — bump it when question data changes.

## AI provider chain

`providers(env)` in `_worker.js` tries, in order:
1. Groq (`GROQ_API_KEY`): `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`
2. OpenRouter (`OPENROUTER_API_KEY`): `google/gemma-4-31b-it:free`
3. Cloudflare Workers AI binding `AI`: `@cf/qwen/qwen3.8-27b`, fallback `@cf/meta/llama-3.3-70b-instruct-fp8-fast`

All AI answers are stored with the label "إجابة ذكاء اصطناعي، غير رسمية" and a confidence (high/medium/low). Workers AI free tier is 10,000 neurons/day shared across the account.

## Database

Two logical datasets, same SQLite schema (`schema.sql`):

- `questions` + `questions_x` (view `questions_all`) — the practice bank: real exam questions with verified answers/explanations, plus AI-generated training questions (`src='ai'`) and no-key questions (`src='na'`).
- `exam_items` + `item_streams` — the question bank (`kind='book'` ministry-book OCR questions, `kind='exam'` past exams). Columns `ai_answer/ai_answer_text/ai_explanation/ai_confidence/ai_label` hold generated answers; `answer_status='confirmed_official'` marks verified keys. `hidden=0` live, `hidden=2` staged.
- App tables: `users`, `creds`, `guest_merges`, `progress`, `answers`, `mistakes`, `streak_days`, `exams`, `ask_usage`, `auth_rl`.

Data lives only in D1 (`mahattat-db`, account-owned) and its Turso mirror (`zaker`). The repo has no question data; seeding is done with SQL dumps via `wrangler d1 execute mahattat-db --remote --file <dump.sql>`.

## Secrets / environment (never committed)

| Name | Where | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | both projects | session cookie signing |
| `GOOGLE_CLIENT_ID` | mahattat | Google sign-in |
| `GROQ_API_KEY`, `OPENROUTER_API_KEY` | mahattat | AI providers |
| `TURSO_URL`, `TURSO_TOKEN` | zaker-eg | preview database |
| D1 binding `DB` | mahattat | production database |
| Workers AI binding `AI` | both projects | free-tier models |

Set secrets with `npx wrangler@3 pages secret put <NAME> --project-name <project>` or in the dashboard. Bindings live under Pages project settings → Functions.

## Deploy

```bash
export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
npx -y wrangler@3 pages deploy . --project-name=mahattat --branch=main --no-bundle --commit-dirty=true
npx -y wrangler@3 pages deploy . --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true
```

Before deploying: bump `?v=` in `index.html` when `zk.js`/`zk.css` change, and bump `CACHE_V` in `_worker.js` when question data changes. Record the current live deployment id first for rollback (`npx wrangler@3 pages deployment list --project-name=<project>`); roll back by promoting the previous deployment from the dashboard.
