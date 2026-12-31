# graphify-release-announcer (Discord Studio)

Your **personal draft studio** for Graphify. Three surfaces on one Vercel site:

1. **Releases** — Coolify-style `#production-releases` posts (single tag or combine 2–10).
2. **Announcements** — `#announcements` drafts from Safi’s X, `@graphify`, star milestones
   (80k / 90k / 100k), latest release teaser, **Exa** live web/news search, and **RSS**
   (Google News + HN by default). Compose from a tweet / release / article URL too.
3. **Reddit** — paste-only community posts grounded on the same signals + `brand/reddit`
   (human voice, low promo, subreddit promo policies). Never auto-posts to Reddit.

**Release posts go out on their own.** A GitHub webhook posts each new release within a minute or so, and a check at 09:00 and 21:00 IST catches anything it missed. Announcements and Reddit stay copy-paste.

> Community **videos/articles** for `#resources` live in the separate site
> `graphify-resources-studio/` (fetch → draft → Trigger).

CLI still covers the release tracker (`generate`, `list`, `track`, `combine`, `--copy`).

> Modeled on how teams like Coolify announce releases: `@Production Releases – vX.Y.Z is now live`,
> grouped highlights (✨ New Features · 🐛 Notable Bug Fixes · 🔒 Security · ⚠️ Breaking · 🛠️ Integrations),
> and a link to the full changelog.

---

## Why

You're not tracking the repo full-time, and raw GitHub release notes are dense/technical. This turns
whatever just shipped into a clean, human-friendly announcement you can drop into Discord in seconds —
without reading the whole changelog or knowing the internals.

## How it works

1. **Fetch** the release from GitHub (latest, or a tag you pick).
2. **Rewrite** the notes into grouped highlights:
   - **With `ANTHROPIC_API_KEY`** → Claude rewrites them into tight, friendly bullets.
   - **Without a key** → a built-in parser groups them (works offline, no cost, still good).
3. **Hand it to you** — printed, saved to `output/<tag>.md`, and (with `--copy`) on your clipboard.

---

## Web app

```bash
npm install
npm run dev            # http://localhost:3000
```

Open the site:

- **Releases** → **Check latest release** (or Combine 2–10) → **Send to Discord** or Copy.
- **Announcements** → **Check for news** → pick a signal → **Draft announcement** → Copy into `#announcements`.
- **Reddit** → **Gather context** → pick subreddit + angle + subtlety → **Draft Reddit post** → Copy title / body into Reddit yourself.
- Optional checkbox **Create image too** (Announcements) — Claude brainstorms from Graphify **Design DNA** (`brand/graphify-design-dna.json`, zanwei schema) + `brand/announce-image.md`, renders SVG atmosphere/type, then **injects official logo PNGs** from `brand/logos/` (never redraws the mark). Download for Discord yourself (never auto-posts).

### Announcement canon (product memory)

Drafts + images load a small shipped canon pack — not RAG:

| File | Purpose |
|------|---------|
| `brand/canon/facts.json` | Launch date, package, CTA policy, neverClaim |
| `brand/canon/voice.md` | Tone |
| `brand/canon/lessons.json` | Append-only corrections when Claude slips |

Runtime: [`lib/canon.js`](lib/canon.js) computes project age from `firstPublicAt`, injects into Claude, then `validateAnnouncement` strips hard-sell / fake timelines. New truth → edit JSON/MD → push. Optionally mirror into workspace `MEMORY.md`.

### Reddit pack

| File | Purpose |
|------|---------|
| `brand/reddit/voice.md` | Length, register, subtlety ladder |
| `brand/reddit/bans.md` | Claude-isms / hard-sell / Discord leakage |
| `brand/reddit/formulas.md` | Angles (builder, milestone, discussion, …) |
| `brand/reddit/subs.json` | Curated subs + `open` / `careful` / `megathread` policy |

API: `/api/reddit` (`mode=meta|context|draft`). Cursor chat skills live in the workspace under `.cursor/skills/reddit-*`.

Toggle **Skip AI** to use templates / the built-in release parser (no Anthropic key). Image generation requires Claude.

### Deploy to Vercel (one-click site)

1. Push this repo to GitHub (`SyedFahad7/graphify-release-announcer`).
2. On [vercel.com](https://vercel.com) → **Add New → Project** → import the repo. Framework: **Next.js**.
3. In **Project → Settings → Environment Variables**, add (server-side only):

| Variable | Why |
|----------|-----|
| `STUDIO_PASSWORD` | **Required.** Long random password for the studio. Sign in at `/login` (12-hour session cookie). With it unset, every page and API route refuses requests |
| `RELEASE_WEBHOOK_SECRET` | GitHub webhook secret for `/api/releases/hook` (HMAC checked) |
| `ANTHROPIC_API_KEY` | Claude wording for releases + announcements + image art direction / SVG |
| `TWITTER_BEARER_TOKEN` | Same token as `graphify-social-bot` / `graphify-tweet-agent` (X read) |
| `EXA_API_KEY` | Live Exa multi-pass search (news + blogs + deep) for press (dashboard.exa.ai) |
| `EXA_DAYS_LOOKBACK` | Optional; default 21 — drop older hits |
| `ANNOUNCE_RSS_FEEDS` | Optional; defaults to Google News + HN Graphify feeds (no key) |
| `GITHUB_TOKEN` | Higher GitHub rate limit for stars + releases |
| `DISCORD_TOKEN` | Bot that posts #production-releases after you click Send |
| `PRODUCTION_RELEASES_CHANNEL_ID` | Discord channel the bot posts into |
| `RELEASE_PING` | Optional. `everyone` (default) pings @everyone on release posts. Set `role` to ping the `@Production Releases` role instead |
| `PRODUCTION_RELEASES_ROLE_ID` | `@Production Releases` role id, used only when `RELEASE_PING=role` |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Stores the approval queue. Run `supabase/migrations/002_release_drafts.sql` |
| `RELEASE_START_AFTER` | Optional. Auto posting treats this tag and everything older as already announced, e.g. `v0.9.123` |
| `CRON_SECRET` | Locks the twice-daily check. Vercel sends it on cron requests |
| `OPENAI_API_KEY` | Optional; only if you want raster PNG via `gpt-image-1.5` |
| `ANNOUNCE_IMAGE_ENGINE` | Default `anthropic` (Claude SVG). `auto` / `openai` if you add OpenAI later |
| `ANTHROPIC_IMAGE_MODEL` | Default = `ANTHROPIC_MODEL` / `claude-sonnet-4-6` |
| `DISCORD_CHAR_LIMIT` | Optional. Bots are capped at 2000, so the post is always one message |
| `ANNOUNCE_HANDLES` | Default `safishamsii,graphify` |
| `STAR_MILESTONES` | Default `80000,90000,100000` |
| `ANNOUNCE_PING` | Default `@everyone` (or an opt-in role text) |

4. Open your `*.vercel.app` URL → **Announcements** → **Check for news**.

Copy `TWITTER_BEARER_TOKEN` from `graphify-social-bot/.env` (do not commit it).

## CLI setup

```bash
npm install
```

Node 18+ (uses the built-in `fetch`). No config needed. Optional: `cp .env.example .env` and add
`ANTHROPIC_API_KEY` for nicer wording.

---

## Everyday use

```bash
# See what's out there and what you've already handled
node index.js list

# Draft the latest release and copy it straight to your clipboard
node index.js generate --copy

# Draft a specific version
node index.js generate v0.9.14

# Leave it running — it pings you + generates a draft the moment a new release drops
node index.js track --interval=15
```

`generate` prints the message, saves it to `output/<tag>.md`, and with `--copy` puts it on your
clipboard so you can paste it into Discord immediately.

### Tracking in the background

`track` polls every N minutes. When a release you haven't handled appears, it generates the draft and
prints a `🔔 NEW RELEASE` notice. Run `node index.js seed` once first if you don't want it to flag the
release that's *already* out. Use `check` for a one-shot version (no loop).

---

## Commands

| Command | What it does |
|---------|--------------|
| `generate [tag]` | Generate the announcement for the latest release (or a specific tag). Default command. |
| `list [n]` | List the latest `n` releases and flag ones you haven't drafted yet (● = new). |
| `track` | Keep running; alert + generate a draft when a new release drops. Never posts. |
| `check` | One-shot version of `track`. |
| `seed` | Mark the current latest as handled, so `track` only flags newer releases. |
| `post [tag]` | *(optional)* Also post it to Discord yourself — needs the Discord env vars. |

## Flags

- `--copy` — copy the generated announcement to your clipboard.
- `--no-llm` — skip Claude, use the built-in parser (offline, no key).
- `--no-save` — don't write the draft to `output/`.
- `--interval=<min>` — `track` poll interval (default 30).
- `--file=<path>` — render from a saved GitHub release JSON (offline / testing; see `samples/`).

---

## Send a release to Discord

The post matches the #production-releases format you already paste (title, `@Production Releases`, highlights, bug fixes, note, install block, changelog link).

1. Run `supabase/migrations/002_release_drafts.sql` in the Supabase SQL editor.
2. On the Vercel project, set `DISCORD_TOKEN`, `PRODUCTION_RELEASES_CHANNEL_ID`, `PRODUCTION_RELEASES_ROLE_ID`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET`.
3. A published GitHub release can hit `POST /api/releases/hook` (event: **Releases**, content type JSON, secret `RELEASE_WEBHOOK_SECRET` or `GITHUB_WEBHOOK_SECRET`). The hook answers immediately and posts in the background.
4. The same check runs on the cron (`/api/releases/poll` at 09:00 and 21:00 IST) in case the hook was missed. It reads the last 100 messages in `#production-releases` plus the `release_drafts` rows. Tags already posted are skipped. One new stable release is posted alone. Two to ten are combined into one catch-up. With a longer gap, only the newest ten are covered. Drafts and prereleases are ignored. A first run with no history records the current release and does not backfill.
5. The site **Send** button still posts whatever you are looking at.

The Discord bot needs **Send Messages** in that channel and permission to mention the Production Releases role. Long posts are split into Discord-sized messages. Only the first message pings the role.

`node index.js post v0.9.14` still posts from the CLI with the same env vars.

## Config (`.env`, all optional)

| Var | Purpose |
|-----|---------|
| `GITHUB_REPO` | Source repo. Default `Graphify-Labs/graphify`. |
| `GITHUB_TOKEN` | Lifts the 60 req/hr anon GitHub limit (any read scope). |
| `ANTHROPIC_API_KEY` | Enables Claude polish. Omit to use the offline parser. |
| `ANTHROPIC_MODEL` | Default `claude-sonnet-4-6`. |
| `PRODUCT_NAME` / `PYPI_PACKAGE` | Shown in the message. Default `Graphify` / `graphifyy`. |
| `RELEASE_ROLE_NAME` | The `@…` text at the top of the message (default `Production Releases`). |
| `DISCORD_*` | Only for the optional `post` command. |
| `MAX_ITEMS_PER_SECTION` | Cap bullets per section (default `0` = show all; auto-fit trims to Discord's limit). |
| `POST_THEME` | `peak` (H1 + emoji headers) or `shadow` (inline title + hollow nested bullets). |
| `DISCORD_CHAR_LIMIT` | Auto-trim to fit one Discord message (default `1990`). |
| `CLEAN_STYLE` | Clean Coolify-style bullets — strip `(#123)` refs + `thanks @x` (default `true`; set `false` for dev-detailed). |

## Files

| File | Role |
|------|------|
| `app/` | Next.js web app: `page.js` (UI), `api/announce/route.js` (serverless generator). |
| `index.js` | CLI (generate / list / track / check / seed / post). |
| `github.js` | Fetch/normalize releases (or load from a file). |
| `content.js` | Release notes → grouped `{ intro, sections }` (Claude or parser). Shared by CLI + web. |
| `parse.js` | Built-in notes → grouped sections (offline). |
| `llm.js` | Claude rewrite into the same grouped shape. |
| `channels.js` | Derives the Production / Feature / Security / Beta posts from one release. |
| `format.js` | Renders an announcement. |
| `discord.js` | Optional `post` command (CLI only). |
| `state.js` | Remembers which releases you've handled (so `track`/`list` are accurate). |
| `samples/` | Example release payloads for offline testing. |
