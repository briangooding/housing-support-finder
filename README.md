# Housing Support Finder

A free, private, guided web app that helps families, friends and caseworkers find
**subsidized or supportive housing, help at home, mental health care and financial relief in Texas**
for someone living with a mental illness. It is built first for **older adults in Tarrant County / North Texas**,
and works statewide for any age.

## Live

https://briangooding.github.io/housing-support-finder/

## What it does

You answer one simple question at a time (about 5 minutes, every question skippable).
The app then builds a personal plan:

- **Your first three steps:** the strongest matches that open the most other doors
- **Every matching program, grouped by topic**, each with *why it may fit*, *why it matters*,
  how to start, phone numbers and links, and a "done / contacted" checkbox
- **Local contacts for your area:** the Local Mental Health Authority, its 24/7 crisis
  line and the homeless coordinated-entry system for 18 Texas regions, plus a statewide lookup
- **A call script** written from your answers, and a **checklist of papers** to gather
- **Copy as text** (to text or email family) and **Print**

### Built for older adults

- **Large, readable type** (Atkinson Hyperlegible at 18px), plus an **A / A+ / A++ text-size control** that is remembered.
- **Read aloud** for every question and for the first steps, using the browser's built-in voice.
- **No auto-advance:** every answer is confirmed with a big Next button, so a tremor or mis-tap never skips a question.
- **"Prefer to talk with a person?"** box on the home page with the free Aging & Disability Resource Center line.
- **Age bands at the real thresholds:** 60 (Area Agency on Aging, simplified SNAP, legal hotline), 62 (senior housing,
  Social Security), 65 (Medicare, SSI without disability proof, property-tax freeze).
- **Questions that drive senior benefits:** help needed with daily tasks, memory, hearing/vision, home ownership, savings
  (the $2,000 SSI/Medicaid limit), scams and loneliness.
- **Senior programs:** STAR+PLUS Medicaid in-home and assisted-living care (with the Qualified Income Trust route above the
  ~$2,982/month limit), Medicare Savings Programs (Part B is $202.90/month in 2026), Extra Help, Medicare mental-health
  coverage and annual plan review, Section 202 senior housing, choosing assisted living safely, Social Security
  spousal/survivor checks, VA Aid & Attendance, Meals on Wheels, dementia evaluation, STAP phones and Talking Books,
  property-tax exemptions/ceiling/deferral, Adult Protective Services, the Legal Hotline for Texans 60+, BenefitsCheckUp
  and the Friendship Line.

### Tarrant County / North Texas

Tarrant County is preselected. Tarrant-only cards appear for Tarrant residents: MHMR of Tarrant County (crisis
817-335-3022 / 1-800-866-2465), the Aging & Disability Resource Center (855-937-2372), JPS Connection (817-702-1001),
Fort Worth Housing Solutions / Arlington Housing Authority / Tarrant County Housing Assistance Office, Meals On Wheels of
Tarrant County (817-336-0912), Trinity Metro reduced fares and ACCESS (817-215-8600), Tarrant Appraisal District
exemptions (817-284-4063), Fort Worth Community Action Partners, Tarrant Area Food Bank and NAMI Tarrant County.
Nearby counties are grouped under North Texas (Pecan Valley Centers, Helen Farabee Centers, NTBHA, LifePath, Denton MHMR).

### What it covers

| Area | Programs |
|---|---|
| Housing | Supportive Housing Rental Assistance (via LMHA), TDHCA Section 811 PRA, HCBS-AMH, Project Access (state hospital / nursing facility), coordinated entry & permanent supportive housing, Housing Choice & Mainstream vouchers, affordable (tax-credit) apartments, HUD-VASH/SSVF, recovery housing, foster-youth help, HOPWA, LIDDA |
| Income | SSI/SSDI (2026 SSI rate $994/mo), SOAR application help, appeals, VA benefits, unemployment, TANF/WIC/CHIP, ABLE accounts (age-of-onset 46 from 2026), EITC/VITA |
| Health | Local mental health authority, Medicaid & the Texas coverage gap, Marketplace, community health centers, county indigent care, medication assistance, Medicare Savings Programs & Extra Help |
| Everyday costs | Emergency rent & eviction help, CEAP utility help, SNAP, food banks, Lifeline phones, Medicaid rides |
| Work | TWS Vocational Rehabilitation, Ticket to Work & WIPA benefits counseling, Medicaid Buy-In, clubhouses & peer support |
| Legal & planning | Disability Rights Texas, legal aid, fair-housing reasonable accommodations, representative payee, supported decision-making, mental health declaration, TCOOMMI / jail diversion |
| Family | NAMI Texas (Family-to-Family, HelpLine), Take Time Texas respite, 2-1-1 |

## How to use

Open the Live link and answer one question at a time (about 5 minutes, every question skippable). The app then builds a personal plan. Answers stay on your device in `localStorage`; **Clear my answers** erases them.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Or enable GitHub Pages for this branch (Settings → Pages).

## How it's built

### Why it's built this way

- **No build step, no server, no tracking.** Plain HTML/CSS/JS, so it runs from any static host
  (GitHub Pages, Netlify) or straight from the folder. Families describing a loved one's
  mental illness should not have to trust a backend: answers live only in `localStorage`, and
  **Clear my answers** erases them (needs two taps, so it can't happen by accident).
- **One question per screen, with a "Why we ask" on each.** People share more honestly, and
  worry less, when they know what an answer is used for.
- **Safety first.** A crisis bar is always visible. If someone may be in danger, the questionnaire
  pauses on a crisis screen with 988, 911 and the local crisis line before going on.
- **Every result explains itself.** The "why this may fit" reasons come from the person's own answers,
  so the family knows exactly what to ask for when they call.
- **Accessible by default.** Atkinson Hyperlegible font (designed for low vision), 48px+ touch
  targets, real form controls, focus management, reduced-motion support, light and dark mode.

### How it looks, and why

The design is based on a caseworker's paper resource folder, because that is what
families already use to sort this kind of help:

- **Grey folder and a white sheet.** It looks like a paper you could print and bring
  to an appointment, which is how many older users will actually use it.
- **Black and white only.** Black text on white gives the highest possible contrast, which
  matters for aging eyes, and it prints cleanly on any printer. With no color to carry
  meaning, every topic has a black divider tab and a plain-text label, so nothing depends on
  telling colors apart (this also helps people with color blindness).
- **Grey highlighter on the strongest matches**, the way a caseworker marks up a list.
- **Emergency help stands out by weight, not color:** the 988 bar is solid black with a heavy rule.
- **Two typefaces:** Bitter for headings and Atkinson Hyperlegible for body text. Atkinson
  Hyperlegible was designed by the Braille Institute for low-vision readers, so similar
  letters and numbers are easy to tell apart.
- **Plain and quiet:** no animation, gradients, badges or arrows; large, square buttons that
  say exactly what they do; underlined links that always look like links.

### Updating information

All content lives in **`js/data.js`**:

- `regions`: local mental health authority name/site/crisis line and coordinated entry per area
- `questions`: the questionnaire (`show(a)` hides questions that don't apply)
- `resources`: each program's text, links, and its `rule(f, a)` (set `only: 'tarrant'` for a region-only card), which returns
  `{ lvl: 2 /* strong match */ | 1 /* worth checking */, why: [...] }` or `null` (hide)

Text can use `{n}` / `{N}` (name, "your loved one", or "you"), `{is}`, `{has}`, `{their}`, `{s}`
etc. so it reads correctly whether the user is helping someone else or themselves.

Content was reviewed in December 2026. Program pages were confirmed against official sources
(Texas HHS, TDHCA, SSA, TWC). **Local crisis numbers and websites for individual mental health
authorities should be re-checked periodically**: the statewide directory at
https://resources.hhs.texas.gov/directories/lmha is the authoritative source.

*This guide gives general information, not legal or medical advice, and cannot promise eligibility.*

## Deploy

GitHub Pages serves the `main` branch (Settings → Pages). Pushing to `main` updates the live site.
