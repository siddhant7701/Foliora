<div align="center">

# 🎨 Foliora

### Turn a resume + GitHub into a deployable portfolio in 2 minutes — with real AI.

**[foliora.in](https://foliora.in)** · 100% free APIs · no keys required

</div>

---

Foliora reads your resume and GitHub, then an AI writes your about page and real
project case studies. Pick a design, recolor it, flip day/night, add your photos
and a gallery — then **download a single, self-contained site you fully own** and
host anywhere.

| Feature | How it works |
|---|---|
| ✍️ Real AI copywriting | [Pollinations.ai](https://pollinations.ai) — free, keyless, OpenAI-compatible |
| 📄 Resume PDF parsing | `pdf.js` runs **in the browser** — nothing is uploaded |
| 🐙 GitHub fetch | Official GitHub REST API (free, no key) |
| 🎨 Multiple designs | Aurora · Minimal · Terminal · Editorial + your own custom designs |
| ☀️🌙 Day / night | Every design supports both modes, toggled live |
| 🌈 Color palettes | 6 palettes recolor any design in the live preview |
| 🖼 Images & gallery | Avatar, per-project images, and a gallery with lightbox |
| 🔗 Smart links | Live-demo + code links per project; URLs in text auto-linked |
| ⬇️ Downloadable site | One dependency-free `.html` file — host on any static host |

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

## 🚀 Publishing client portfolios live

Foliora can host the portfolios it generates — no manual export needed.

After generating, click **Publish**. Each site goes live at:

| If you… | The live URL is | Needs |
|---|---|---|
| have a domain | `https://<slug>.foliora.in` | wildcard DNS `*.foliora.in` → the app, + `NEXT_PUBLIC_SITE_DOMAIN=foliora.in` |
| don't (yet) | `https://<your-app>/p/<slug>` | nothing — works out of the box |

So it's **dynamic either way**: with a domain you get clean subdomains; without one,
the `/p/<slug>` link is still fully live and shareable. The owner can set a custom
slug at publish time.

### Auto-delete after a month
Published sites carry an expiry (`SITE_RETENTION_DAYS`, default **30**). They are
removed both **lazily** (an expired link 404s and self-deletes) and by a **daily
cleanup cron** at `/api/cron/cleanup`. On Vercel this is wired automatically via
[`vercel.json`](vercel.json); elsewhere, hit that endpoint daily (system cron,
GitHub Action, or `/loop`) with `Authorization: Bearer $ADMIN_TOKEN`.

### Admin panel
Visit **`/admin`**, sign in with `ADMIN_TOKEN`, and you can see every live client
site (created date, expiry, days-left, view count) and **delete** any of them — which
takes the live site down immediately.

> **Storage.** [`lib/store.js`](lib/store.js) has two interchangeable backends and
> picks one automatically:
> - **Filesystem** (default) — for VPS / Render / Railway / Fly / self-host.
> - **Redis** — for **Vercel / Netlify** serverless. Set Vercel KV
>   (`KV_REST_API_URL` + `KV_REST_API_TOKEN`) **or** Upstash
>   (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) — both free — and the
>   app switches over with no code changes. Redis key TTL also **auto-deletes
>   expired sites**, so on serverless you don't even need the cron.

## Deploy Foliora (the app)

Standard **Next.js 14** app — deploy on a Node host (VPS, Render, Railway, Fly) or
Vercel/Netlify (see storage note above). Configure env vars from
[`.env.local.example`](.env.local.example). For subdomains, point `A`/`CNAME`
records for both `foliora.in` and `*.foliora.in` at the app.

## Or just download a portfolio

Don't want to host it? Click **Download** for a zero-dependency `.html` file:
- **Netlify Drop** — drag onto <https://app.netlify.com/drop>
- **GitHub Pages** — rename to `index.html`, push, enable Pages
- **Vercel / Cloudflare Pages** — drop into any static project

---

## ➕ Adding your own portfolio designs (owner only)

New designs are added from the **filesystem** — there is no public upload UI, so
only you (with access to the hosted files) can add them.

1. Copy [`designs/_TEMPLATE.css`](designs/_TEMPLATE.css) to `designs/<your-name>.css`
   (e.g. `designs/neon.css`). Files starting with `_` are ignored.
2. Edit the CSS. The HTML structure and all class names you can target are
   documented at the top of the template. The visitor's chosen palette is exposed
   as `var(--accent)`, `var(--accent2)`, `var(--grad)`, and a day/night baseline as
   `var(--bg)`, `var(--surface)`, `var(--text)`, `var(--muted)`, `var(--line)`.
3. Optional meta comments: `/* name: ... */`, `/* desc: ... */`, `/* mode: dark|light */`.
4. Run `npm run designs` (or just redeploy — it runs automatically on
   `predev`/`prebuild`).

The loader **validates** that each file styles the required classes
(`.hero .name .card .skills`); anything missing is skipped with a warning. Valid
designs appear as an option for **all visitors**, marked with a `custom` badge.
See [`designs/neon.css`](designs/neon.css) for a full working example.

## Optional upgrades (still free)

Copy `.env.local.example` → `.env.local`:
- `GROQ_API_KEY` — higher-quality AI via Groq's free tier (llama-3.3-70b)
- `GITHUB_TOKEN` — raises the GitHub rate limit from 60/hr to 5000/hr

## How the AI fallback works

If the free AI endpoint is busy, Foliora falls back to a deterministic generator
built from your GitHub repos + skills, so you **always** get a portfolio.

## Project structure

```
app/
  page.js                      UI: builder + live editor + publish
  admin/page.js                owner admin panel (/admin)
  layout.js                    metadata / SEO
  globals.css                  app styling
  p/[slug]/route.js            serves a published portfolio live
  api/generate/route.js        AI copywriting (Pollinations / Groq + fallback)
  api/github/route.js          GitHub profile + repos
  api/publish/route.js         publish a portfolio -> live URL
  api/admin/sites/route.js     list sites (auth)
  api/admin/sites/[slug]/route.js   delete a site (auth)
  api/cron/cleanup/route.js    delete expired sites
middleware.js                  <slug>.domain -> /p/<slug>
lib/
  buildPortfolio.js            renders the standalone portfolio HTML
  sharedCss.js                 structural CSS shared by all designs
  themes.js                    built-in themes + palettes + registry
  store.js                     published-site storage + expiry
  slug.js / adminAuth.js       helpers
  customDesigns.generated.js   auto-generated from /designs (git-ignored)
designs/                       owner-added portfolio designs (*.css)
scripts/build-designs.mjs      validates & registers designs
data/                          published sites at runtime (git-ignored)
vercel.json                    daily cleanup cron
```

---

<div align="center"><sub>Built with free APIs. Your data never leaves your browser.</sub></div>
