# TrimPulse — Architecture

## Overview

One Node.js process serves the Next.js app and runs an in-process background worker. A Python child process handles speech recognition. Media files and a SQLite database live on local disk (`DATA_DIR`, `/data` in Docker).

```
 Browser (Next.js App Router pages + client components)
        │  fetch / XHR (same-origin, session cookie)
        ▼
 Next.js server (route handlers)
   ├─ auth / sessions / rate limits
   ├─ projects: streaming upload → ffprobe → credits → enqueue analyze
   ├─ clips: PATCH settings/title, POST render, GET
   ├─ media/[kind]/[id]: owner-checked streaming with HTTP Range
   └─ billing: Stripe Checkout / Portal + /api/stripe/webhook
        │
        ├─ SQLite (DATA_DIR/app.db, WAL)
        ├─ Files: uploads/, renders/, posters/, tmp/
        └─ In-process job queue (src/lib/worker.ts, started by instrumentation.ts)
                ├─ analyze: extract audio → worker/transcribe.py (faster-whisper) → detect.ts → insert clips
                └─ render:  render.ts → FFmpeg (ffmpeg-static) → MP4 + poster JPG
```

Why this shape for Phase 1: one deployable unit, no managed queue or object store to pay for, and the whole state is two things (one SQLite file + one media directory) you can back up. The queue interface is isolated in `worker.ts`, so moving to Redis/Postgres + separate workers later does not change the API routes.

### Hosting modes

- **Node server (local, Docker, any VPS):** everything above. `instrumentation.ts` starts the worker at boot. `npm run dev` and `npm run start` put `worker/.venv/bin` first on `PATH`, so `transcribe.ts` runs the virtualenv Python as `python3`; set `PYTHON_BIN` to use a different interpreter.
- **Freebuff Sites (Cloudflare Worker via OpenNext):** production and preview sites with marketing pages and static assets only. `src/lib/runtime.ts` detects workerd (`isWorkersRuntime()`). In that mode `instrumentation.ts` does not start the worker, `getCurrentUser()` returns null without reading SQLite, `requireUser()` redirects to `/`, `/login` and `/signup` render a hosted-site notice, and every studio API handler returns 503 `preview_only` through `previewUnavailable()` in `http.ts`. `/api/health` answers `{ ok: true, runtime: "workers-site", database: false }`.

## Request and job flow

### Upload and analysis

1. `POST /api/projects` (multipart): auth required, same-origin check, rate limit, plan checks (upload size, source minutes, remaining credits, storage quota) before accepting the file.
2. The file streams to `uploads/<userId>/<projectId>.<ext>`; `ffprobe` reads duration, dimensions and audio presence.
3. Credits are charged for `ceil(duration / 60)` minutes and recorded in `usage_events` (`kind = 'analysis_minute'`).
4. An `analyze` job is queued and the worker picks it up in the same process.
5. Worker steps: extract 16 kHz mono WAV with FFmpeg → `worker/transcribe.py` with faster-whisper (`base.en`, CPU int8; WAV is decoded with `wave` + numpy and passed as an array, avoiding a PyAV 19 incompatibility with faster-whisper 1.2) → sentence building and scoring in `detect.ts` (optional LLM refinement if `OPENAI_API_KEY` is set) → insert `clips` rows with captions, reasons and default settings → project `ready`.
6. On failure: project `failed`, credits refunded (`refund_minute` event, `projects.credits_used` zeroed), error saved. On worker restart, jobs left in `running` are recovered; interrupted analysis is retried or refunded.

### Editing and rendering

1. `/studio/[id]` loads project, transcript-derived clips, settings and watermark flag server-side.
2. The client previews the source file directly with a live caption overlay (CSS container-query units keep caption size proportional to the preview), scrubs, trims, changes aspect/focus/captions/music. `PATCH /api/clips/[id]` autosaves; any change resets status to `draft`.
3. `POST /api/clips/[id]/render` checks ownership and deduplicates: if a render job for the clip is queued or running, the existing job is returned with `alreadyRunning: true`.
4. Worker renders in one FFmpeg pass: trim + scale/crop to plan output size (`outputSize` in `plans.ts`) → burn captions and watermark from a generated ASS file (`captions.ts`) with fonts copied to a temp directory → audio chain: highpass, music loop with volume, sidechain ducking under voice (`sidechaincompress`), `amix`, limiter, then `loudnorm` to about −14 LUFS / −1.5 dBTP and 48 kHz resample → H.264 + AAC MP4 with `+faststart`. A poster JPG is extracted from the render.
5. Client polls the clip; when `rendered`, it offers MP4, cover, SRT and copyable caption text.

### Media privacy

`GET /api/media/[kind]/[id]` accepts `render`, `poster` or `source`, requires a valid session, and checks that the clip/project belongs to the user (admin role may access for support). Files stream with `Content-Range` support (206) so the `<video>` element can seek.

## Data model (SQLite)

| Table | Purpose |
| --- | --- |
| `users` | id, email (unique), name, scrypt password hash, plan, role (`admin` / `user`), created_at |
| `sessions` | id (hashed token), user_id, created_at, expires_at |
| `projects` | uploaded source metadata, status/progress, transcript JSON, transcript_source, credits_used |
| `clips` | title, hook, description, start/end, score, reasons JSON, captions JSON, settings JSON, status, output/poster paths + dimensions |
| `jobs` | type (`analyze` / `render`), status, progress, message, error, attempts, project_id / clip_id |
| `usage_events` | append-only meter: `analysis_minute`, `refund_minute`, render events; optional unit_cost_usd for cost tracking |
| `subscriptions` | user_id, Stripe customer/subscription ids, plan, status, current_period_end |

Schema creation is idempotent (`CREATE TABLE IF NOT EXISTS` in `db.ts`). There are no migrations yet; before changing columns in production, add a migration step or versioned schema.

## Clips and captions

- **Transcription** returns word timestamps. `detect.ts` groups words into sentences using punctuation and pauses, glues lowercase continuations back onto the previous sentence, scores each sentence (question opening, question-style start, power words, numbers, "you" language, length) and packs consecutive sentences into 18–45 s clips (target ~30 s) that end on sentence boundaries. Titles, hooks, descriptions and hashtags are derived from the clip text.
- **Scores are a transcript reading**, not a prediction of views. The UI says so.
- **Captions**: `buildCaptionPages` splits words into 2–5 word pages; `buildAss` writes ASS styles:
  - `punch` — Anton, uppercase, white with heavy outline; active word in accent yellow.
  - `clean` — Barlow Condensed Bold, sentence case, semi-transparent box.
  - `karaoke` — Barlow Condensed ExtraBold, uppercase, white; active word in accent orange-red.
  - `Mark` — small top watermark (Free plan only): "Made with TrimPulse" in Inter Tight.
  - Margins keep captions clear of platform UI (9:16: 23.5% from the bottom; 1:1: 18%; 16:9: 8%).
- **Audio**: three original beds (`public/music`: Warm Pulse, Night Drive, Soft Focus) synthesized by `scripts/make_music.py`. `sidechaincompress` dips the music under speech when ducking is on.

## Security

- Passwords hashed with scrypt (per-user random salt, timing-safe compare).
- Session tokens are random 256-bit values stored in the `sessions` table with an expiry date. Cookie is `HttpOnly`, `SameSite=Lax`, and marked `Secure` when `NODE_ENV=production` and `APP_URL` starts with `https://`.
- All mutating API routes verify same-origin (`Origin` matches host) and JSON/multipart expectations.
- Every project, clip, job and media route checks ownership server-side. Admin routes check role or `ADMIN_EMAILS`.
- Sliding-window rate limits on auth, uploads and renders (in-memory; fine for one instance).
- Upload validation: allowed MIME/extensions, size cap from plan, ffprobe check, source minutes cap.
- Stripe webhook signature verified with `STRIPE_WEBHOOK_SECRET`.
- Secrets come from environment variables only. No keys are stored in the database or sent to the browser.
- Input used in FFmpeg is never passed through a shell from user text; FFmpeg is spawned with an argument array. Caption text is escaped before it is written into the ASS file.

## Cost and reliability controls

- Credit caps bound monthly compute; failed analysis refunds credits.
- Render jobs are deduplicated per clip; analysis is charged once per upload.
- Temp files are removed after jobs; `DATA_DIR/tmp` is safe to clear when idle.
- Previews play the original file directly; no preview renders are generated.
- LLM refinement is opt-in and only sends transcript text (never video/audio).
- Renders use FFmpeg from `ffmpeg-static`; no system FFmpeg install needed.
- `GET /api/health` checks the database for container health checks.

## Scaling path (when one box is not enough)

Current design limits: one app instance, SQLite single-writer, local disk, worker competes with web requests for CPU.

In order:

1. **Move media to S3/Cloudflare R2** (`storage.ts` already centralizes file paths) and keep SQLite or move to Postgres. Serve media through signed URLs or keep the proxy.
2. **Extract the worker** (`worker.ts`) into its own process/service and replace the in-process queue with Redis/BullMQ or Postgres-backed jobs. Web and render workers scale separately.
3. **Horizontal web scaling** behind a load balancer once sessions are in a shared store (they already live in SQLite/Postgres) and rate limits move to Redis.
4. **GPU or larger Whisper model** (`small.en` / `medium`) for better accuracy as a paid "high-accuracy" option; keep `base.en` as the default to protect margins.
5. **Dedicated render nodes** for 4K/long-form if those tiers launch.

## Known gaps

- No email service (password reset, verification, receipts, dunning notices).
- Stripe integration is untested against live/test keys in this environment.
- Optional LLM refinement untested.
- No database migrations tool; schema uses `CREATE TABLE IF NOT EXISTS`.
- Caption editing changes the displayed and exported text and SRT, but word timing is re-spread evenly within the original phrase time rather than re-aligned by forced alignment (a limitation of text edits).
- Clip detection is heuristic (English-focused prompt/whisper model `base.en`); non-English sources are not supported yet.
