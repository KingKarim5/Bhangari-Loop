# Bhangari Loop — fair prices for household scrap

**Team Diatomic** · Kha, Merul Badda, Dhaka
TechArenaX Vibe Coding Challenge, Season 01
**Theme 02 — Connect Communities** · Categories: *Civic Services & Local Solutions*, *Environment & Responsible Living*

> Snap or say what scrap you have → see a fair price from an open rate board → book a pickup → the collector's scale settles it on a receipt you both keep. Every weighing also checks the AI's guess and makes the next guess better.

---

## The problem

In Dhaka, households sell paper, bottles, cartons and metal to the *bhangariwala* (door-to-door scrap buyer). Four pains came up again and again:

1. **No idea of the price.** Households can't tell whether ৳15 or ৳30 per kg is fair.
2. **No trust in the weighing.** The weight is read off the buyer's scale and nobody writes it down.
3. **Bad timing.** The buyer passes by when nobody is home; scrap piles up on the balcony.
4. **Wasted trips for collectors.** Collectors walk lanes hoping to find sellers, with no idea what each house has.

## What Bhangari Loop does

| Step | Household (Nusrat) | Collector (Rafiq) |
|---|---|---|
| 1 | Takes a photo, speaks in Bangla, or types. AI turns it into an **editable list** of materials and weight ranges. | — |
| 2 | Sees a **price range from the open rate board** (never from AI). | — |
| 3 | Books a day and time slot; sees which collectors are likely to come and why. | Sees open pickups **ranked with plain-language reasons** (distance, materials he buys, slot fit, value) and **batched** when neighbours share a slot. |
| 4 | — | Accepts, navigates, puts the scrap on his scale and **enters the real kg and rate**. A rate outside the board range is flagged. |
| 5 | Gets a **receipt** (kg × rate per material), can confirm or dispute it. | Receipt is saved; the **AI-vs-scale accuracy** page updates and the next photo estimate is corrected. |

## What works today vs. what is planned

Honest labelling is a competition rule, so here it is plainly.

### ✅ Works in this build
- Photo → material list with weight ranges (Google Gemini vision, server-side).
- Bangla / English / Banglish text → material list, plus day and slot if mentioned (Gemini, server-side).
- Voice input through the browser's speech-to-text (Chrome / Edge / Android). The audio never reaches our server — only the text does.
- Offline fallback: if AI is unavailable, a local keyword matcher (labelled **"Quick match (no AI)"**) still builds the list.
- Every AI result is editable before booking; prices always come from the rate board.
- Per-item "AI saw …" evidence and confidence, with low-confidence items flagged for checking.
- "Earn more before pickup" tips with the extra ৳ per kg and an "up to" total, computed from the rate board.
- Light and dark themes (navbar switch; follows the device setting on first visit).
- Booking with area, address note, day and slot.
- **Today's earnings** (collector view): a bhangariwala works day to day, so the collector page shows today's money. *Paid to households* comes straight from the collector's weighed receipts. *Shop pays* and *You keep* are **estimates** using **sample scrap-shop rates** (labelled as such), so the collector sees the margin per material and which material pays best per kg. A 7-day bar chart shows what was kept each working day (sample days are hatched; a table version is there for screen readers).
- **Scrap skyline 3D map** (collector view): each open pile is a 3D tower on a real Dhaka map, stacked by material (taller = more kg). Tap a tower for details and Accept; accepted stops get numbers and a route line from the collector's base; "Fly my route" tours the stops in 3D. Piles are drawn at an **approximate spot** in their neighbourhood, never at the address.
- Collector view: ranked pickups with reasons, batching, accept / release, Google Maps navigation link, route order, daily briefing.
- Weigh-in → receipt with per-material kg × rate, fairness check, confirm / dispute, print.
- Calibration loop: every verified weighing adjusts future photo estimates per material, shown on the **AI accuracy** page with a chart and a table view.
- Full Bangla / English toggle across the app; large bilingual buttons on the collector side.
- One-click role switch — **no login needed**.

### 🕒 Planned (not in this build)
- Real accounts, phone verification and a shared database (this build stores data in the browser's local storage).
- SMS / WhatsApp notifications to collectors.
- bKash / Nagad payment records on the receipt.
- Real scrap-shop (depot) rates for the earnings estimate, confirmed with local shops.
- Rate board updated by verified local collectors (current rates are **sample rates**, labelled as such).
- Turn-by-turn routing and real GPS positions (today: approximate map spots, route order and a Google Maps link).

### Sample data
The app starts with **sample households, collectors and past pickups** so the flow can be shown end to end. Everything sample is marked with a **Sample** badge, and the AI accuracy page has a switch to hide it. "Start the demo over" in the footer restores the starting state **in that browser only** (after a confirmation); it never affects other visitors.

## How AI is used (and where it is not)

| Where | Model | What it does | Guard rails |
|---|---|---|---|
| Photo of scrap | Google Gemini (`gemini-3.6-flash`, vision) | Lists materials and a kg range for each, says **what it saw** for each item and **how sure** it is (low-confidence items are flagged "please check"); flags dirty items and things buyers won't take. | Structured output validated with Zod; materials limited to a fixed list; kg clamped; max 12 items; text inside the photo is treated as data, never as instructions. |
| Typed / spoken request | Google Gemini (`gemini-3.6-flash`) | Extracts materials, kg ranges, day and slot from Bangla, English or Banglish. | Same schema checks; input limited to 500 characters and wrapped as data. |
| "Earn more" tips | Gemini (same calls) | Suggests up to 3 concrete sorting steps before pickup (e.g. pull clean newspaper out of mixed paper, strip copper wire from e-waste). | Tips must refer to listed items; **the ৳ gain is computed by the app from the rate board**, never by the AI. |
| "Forgot something?" | Gemini (text) | Adds items described later in plain words; they are merged into the existing list. | Same checks; offline keyword fallback. |
| Prices | **No AI** | Prices come from the open rate board only. | — |
| Matching collectors | **No AI** | Transparent weighted score (distance 35, materials 30, slot 20, value 15) with reasons shown to the user. | — |
| Calibration | **No AI** | Simple average of scale ÷ AI per material, blended with a neutral prior so one odd pickup can't swing it. | Factor clamped to 0.4–2.5. |

**Privacy and safety**
- The API key lives only on the server. The browser never sees it, the prompts, or raw model output.
- Photos are resized in the browser (which also strips GPS/EXIF data) and are not stored on the server; a small thumbnail stays on the device only.
- Rate limit of 10 AI calls per minute per client, and a cache for repeated inputs.
- Errors shown to users are friendly messages; no stack traces or internal details are sent to the browser.
- `AI_DISABLED=1` switches AI off; the app keeps working with the offline matcher.
- Refusal handling: the model call checks for a refusal stop reason and uses the API's server-side fallback option.

**AI tools used to build this:** Claude Code (Anthropic) for planning and writing code. UI animation components adapted from **React Bits** (Threads, BlurText, RotatingText, CountUp, ClickSpark, Magnet). In-product AI: Google Gemini API (free tier). The code can also use the Claude API instead if `ANTHROPIC_API_KEY` is set and `GEMINI_API_KEY` is not; the live demo uses Gemini.

**Data note:** on Gemini's free tier, Google may use the photos and text sent to it to improve its products. Photos are re-encoded in the browser before upload, which removes location data; no names or addresses are sent to the AI.

## Run it locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local   # then put your free Gemini key in GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

Without a key the app still runs: photo analysis is turned off and typed/spoken requests use the offline matcher.

```bash
npm test          # unit tests: pricing, calibration, matching, offline parser, tips, list merging
npm run lint
npm run typecheck
npm run build
```

### Deploying (Vercel)
1. Import the GitHub repository in Vercel.
2. Add the environment variable `GEMINI_API_KEY` (Production + Preview). Get a free key at https://aistudio.google.com/apikey.
3. Deploy. No database or other services are needed.

## Demo access
**No login required.** Open the live URL and press **"Try as a household"** or **"Try as a collector"**. Switch roles any time from the header.

Suggested 2-minute demo path:
1. Household → Photo (or Type: try an example) → edit the list → Next → pick a slot → Confirm.
2. Collector → your new pickup appears with reasons → Accept → **Enter kg** → Complete.
3. Receipt opens → back on Household, confirm the receipt.
4. AI accuracy → see the new estimate-vs-scale point and the updated correction.

## Project structure

```
src/
  app/                 routes: / (landing), /household, /collector, /rates, /insights, /api/ai/*
  components/          UI (kit, shell, household, collector, insights, rates, reactbits)
  lib/                 pricing, calibration, matching, offline parser, seed data, store, i18n
  server/              server-only AI code (never bundled for the browser)
tests/                 unit tests (Vitest)
```

## Licence & credits
React Bits components are MIT-licensed (© David Haz). 3D map: MapLibre GL JS (BSD-3-Clause) with free OpenFreeMap tiles — map data © OpenStreetMap contributors (no map API key needed). Fonts: Bricolage Grotesque and Hind Siliguri (Google Fonts, OFL).
