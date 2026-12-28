# Golden Paws Pet Grooming — Website

Static HTML marketing site for Golden Paws Pet Grooming (Lexington, MA), deployed via GitHub Pages.

This file mirrors `CLAUDE.md` for Codex/agent workflows. Keep both files aligned whenever project rules, deployment notes, site structure, content rules, or project history change.

## Keep private

- This repo is public. Business plans, prices under discussion, marketing plans, analytics numbers, customer details, form or sheet links, project history and internal notes never go here.
- They live in the vault at `01-projects/golden-paws-website/`. Read `WEBSITE-GUIDE-ARCHIVE.md` there for the full history, deferred work and form setup before changing booking, tracking or town pages.
- Record finished work in the vault, not in this file. Change this file only when a technical or content rule changes, and keep `CLAUDE.md` and `AGENTS.md` aligned.
- Never force-add an ignored file. GitHub Pages can serve tracked files at the website's address.

## Deploy model

- Repo: `github.com/mannydearaujo/goldenpaws`
- Served by **GitHub Pages from `main`**, custom domain **goldenpawspetgrooming.com** (`CNAME` file at root).
- **There is no staging branch.** Pushing to `main` deploys live immediately. Established workflow is direct commits to `main` — confirm with the user before pushing anything that isn't ready to go live.
- Extensionless URLs work in production (e.g. `/book` → `book.html`) but **404 on local preview** (`python -m http.server`) — don't treat that as a bug.
- **Stub policy (2026-11-12):** the 11 "coverage moved" town stubs are `noindex, follow` with **no** canonical tag (a `noindex` page should not also point its canonical at a different URL). They carry GA4 and `lead-tracking.js` so calls and bookings from them are counted, and they stay out of the sitemap. `404.html` is the branded not-found page GitHub Pages serves.
- Canonical domain `https://goldenpawspetgrooming.com/` is used for all asset/OG/canonical URLs — never relative-link to GitHub raw or Pages subdomain.

## Stack

Plain HTML + one shared stylesheet, no build step, no framework.

- `assets/css/brand.css` — single shared stylesheet (980 lines) loaded with a **cache-busting query string** (`brand.css?v=N`) on every page. **Bump `N` on every edit to brand.css** or browsers (Safari especially) serve stale CSS. Current version: `v=19` (bump to `v=20` on next brand.css edit) on all pages.
- `assets/logo/` — SVG logo family.
- `assets/brand/` — favicons + OG images.
- `lead-tracking.js` — GA4 event tracking helper, included in `<head>` of every page. Defines `window.gpTrackLead`, also pushes to `dataLayer` for GTM, and loads `gtag.js` directly if not already present. **GA4 events are sent directly via this script's own `gtag()` calls, not through GTM** — GTM (`GTM-PK5D6W8R`) was removed from every page on 2026-11-13 because it had zero tags configured, so don't add GA4 tags in GTM without first removing the direct `gtag()` calls here, or every lead event will double-count.
- GA4 property: `G-29DBKD0B56`.
- `automation/lead-automations.gs` — tracked copy of the standalone Apps Script project ("Golden Paws Lead Automations", lives at script.google.com under `goldenpawslexington@gmail.com`) that sends a branded HTML confirmation email to new-client Tally submissions. Reads the form's Google Sheet via `SpreadsheetApp.openById()` and finds the `Full Name`/`Name` and `Email` columns by header text, runs on a 10-minute time-based trigger. Apps Script doesn't deploy from git — edit in the Apps Script editor and paste the result back into this file.
- The full branding-kit folder (`Golden_Paws_Complete_Branding_Logo_Kit/`) and `.claude/` are **gitignored** — local reference only, not deployed.

## Design system (rebranded June 2026)

Bright/bubbly look:
- Sky-blue `#25B8E8` page canvas, cream `#FFF7EF` / white rounded content cards floating on it.
- Accent colors: vivid gold `#F7C600`, crimson `#B51F2E`, royal `#1D4ED8`, deep-navy-ink text `#152A4D`.
- Fonts: Baloo 2 (display/headings) + DM Sans (body).
- Logo = HTML lockup (gold paw + crimson "Golden Paws" + centered royal "PET GROOMING", no flank dashes) — full color in header, full color on cream footer card.
- Homepage hero uses a round-framed photo (`DSC08751.jpg`).
- Mobile nav = hamburger toggling `.gp-open` on `#gp-nav`.
- `brand.css` includes **legacy compatibility aliases** (`--red`/`--navy`/etc CSS vars, `.gp-container`, `.gp-btn-navy`) so older page markup still styles correctly without rewriting every page's classes.

## Site structure (42 pages)

- `index.html` — homepage, including the swipeable grooming gallery at `/#gallery`
- `book.html` — booking choice page
- `new-client-intake.html` — new-client request page (Tally)
- `existing-client-booking.html` — existing-client MoeGo booking page
- `services.html` — services hub
- `breed-grooming.html` — breed-grooming hub (note: **not** `/breeds`)
- `service-areas.html` — service-area index
- 4 service-detail pages: bath/brushout, deshedding, nail trim, puppy first groom
- 9 breed-specific grooming pages (Lexington): bernedoodle, bichon frise, cocker spaniel, golden retriever, goldendoodle, labrador retriever, poodle, schnauzer, shih tzu
- 22 town pages: `dog-grooming-<town>-ma.html` (Acton, Arlington, Bedford, Belmont, Billerica, Burlington, Chelmsford, Concord, Lincoln, Malden, Medford, Melrose, Newton, Reading, Stoneham, Tewksbury, Wakefield, Waltham, Watertown, Wilmington, Winchester, Woburn)

Every page shares: header (logo lockup + hamburger nav), cream footer, favicons + manifest + OG/Twitter tags, GA4, canonical link, breadcrumbs. No inline `<style>` blocks remain on any page.

## Content rules (apply site-wide, no exceptions)

1. **No "one dog at a time" phrasing** — falsely implies a single-dog salon (there are multiple groomers). Use "dedicated groomer / unhurried / appointment-only" instead.
2. **No em-dashes anywhere in the HTML** — reads as AI-generated/AI-slop to the owner. Use commas or periods. Zero remain across all 40 pages as of June 2026 — keep it that way.
3. **Never invent local facts.** Town-page local detail (roads, exits, borders, parks) must be verifiable, not fabricated.
4. **Cat grooming is removed site-wide** — don't reintroduce it.
5. Google rating displayed as **4.6**.
6. Use the core grooming steps for Bath & Tidy Trim. List teeth brushing as a separate add-on. Omit the retired Senior Dog Package and the former complimentary add-on offer.
7. Town pages must avoid doorway-page/duplicate-content risk: genuinely unique, human-voiced copy per town (real local detail, varied H2 structure, per-town FAQ). Visible FAQ copy and `FAQPage` JSON-LD must stay in sync.

## Nav + CTA + tracking conventions

- Header nav order: **Home · Services · Breed Grooming · Service Areas** (Gallery/Reviews intentionally dropped from global nav).
- Mobile sticky CTA bar (`.gp-mobile-cta`) = three buttons: **Call / Text / Book**.
  - Text button: `sms:7812749144`, `data-track="sms_tap"`.
  - `.gp-m-text` style = gold background / navy text.
- Homepage + booking-page hero CTAs are split into trackable **Call** (`phone_tap`) and **Text us** (`sms_tap`) rather than one combined "Call or text" button.
- GA4 Key Events confirmed active (verified directly via GA4 Admin API 2026-08-18): `phone_tap`, `booking_click`, `sms_tap`, `new_client_intake_submit`.
- Each `dog-grooming-<town>-ma.html` has an extractable AEO-style question H2 ("Do you groom dogs from `<town>`, MA?") right after the intro, for AI-search answer extraction. The 4 service-detail pages already had 7–8 question H2s each.
- Breadcrumb dead-ends are fixed: breed pages link back to `/breed-grooming`, service pages link back to `/services`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).


## Agentic OS — vault-first session protocol

This repo is part of Manny's Agentic OS. The BRAIN is the manny-ai-os Markdown vault:
  VAULT = /Users/mannydearaujo/manny-ai-os
  (canonical value: VAULT_PATH in /Users/mannydearaujo/Agentic OS Build/config/os.config)

Your project record is `VAULT/01-projects/<project>/`, matched by repo name:
  northatlasstudio → north-atlas-studio      goldenpaws → golden-paws-website
  golden-paws-dashboard → golden-paws-dashboard   alpha-gutter → alpha-gutter-website

### START — read before touching anything
1. Read `VAULT/00-brain/SOURCE-OF-TRUTH.md` (ordering + safety rules).
2. Read this project's `VAULT/01-projects/<project>/`: CURRENT-STATE.md, then TASKS.md,
   HANDOFF.md, CONTEXT.md. That is the truth for context, decisions, and open work.
3. Read this repo's local AGENTS.md (Codex) / CLAUDE.md (Claude).
4. If `graphify-out/graph.json` exists, use `graphify query/path/explain` before broad file reads.
5. Restate the current state + top open tasks, and confirm the task, before changing code.

### END — after any meaningful work, keep the vault fresh
1. Append to CURRENT-STATE.md "Recent Work": dated, 1–2 lines on what changed (commits/PRs/URLs).
2. Update TASKS.md (check off done, add new) and HANDOFF.md (what the next session must know).
3. Move finished/decided items out of "Open Work"; record any new decisions.
4. Commit + push BOTH this repo AND the vault. After code changes, run `graphify update .`.
5. Needs Manny but not a hard gate → file a task:
   `bash "/Users/mannydearaujo/Agentic OS Build/bin/file-task.sh" "one actionable line"`.
   Hard sign-off (deploy, send, publish, scope, spend) → write an approval request into
   `/Users/mannydearaujo/Agentic OS Build/.ops/approvals/pending/`.

### Rules
- Manny's latest explicit instruction wins, then SOURCE-OF-TRUTH ordering.
- No external actions (deploy, DNS, send, publish, spend, delete, credentials) without approval.
- No secrets in any repo. Code repos own code truth; the vault owns context/decisions.
- If work changed durable state, it belongs in the vault — never leave it only in chat.
