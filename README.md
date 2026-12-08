# Steady Ground Texas

A free, private, guided web app that helps families, friends and caseworkers find
**subsidized or supportive housing, mental health care and financial relief in Texas**
for someone living with a mental illness.

You answer one simple question at a time (about 5 minutes, every question skippable).
The app then builds a personal plan:

- **Your first three steps:** the strongest matches that open the most other doors
- **Every matching program, grouped by topic**, each with *why it may fit*, *why it matters*,
  how to start, phone numbers and links, and a "done / contacted" checkbox
- **Local contacts for your area:** the Local Mental Health Authority, its 24/7 crisis
  line and the homeless coordinated-entry system for 18 Texas regions, plus a statewide lookup
- **A call script** written from your answers, and a **checklist of papers** to gather
- **Copy as text** (to text or email family) and **Print**

## What it covers

| Area | Programs |
|---|---|
| Housing | Supportive Housing Rental Assistance (via LMHA), TDHCA Section 811 PRA, HCBS-AMH, Project Access (state hospital / nursing facility), coordinated entry & permanent supportive housing, Housing Choice & Mainstream vouchers, affordable (tax-credit) apartments, HUD-VASH/SSVF, recovery housing, foster-youth help, HOPWA, LIDDA |
| Income | SSI/SSDI (2026 SSI rate $994/mo), SOAR application help, appeals, VA benefits, unemployment, TANF/WIC/CHIP, ABLE accounts (age-of-onset 46 from 2026), EITC/VITA |
| Health | Local mental health authority, Medicaid & the Texas coverage gap, Marketplace, community health centers, county indigent care, medication assistance, Medicare Savings Programs & Extra Help |
| Everyday costs | Emergency rent & eviction help, CEAP utility help, SNAP, food banks, Lifeline phones, Medicaid rides |
| Work | TWS Vocational Rehabilitation, Ticket to Work & WIPA benefits counseling, Medicaid Buy-In, clubhouses & peer support |
| Legal & planning | Disability Rights Texas, legal aid, fair-housing reasonable accommodations, representative payee, supported decision-making, mental health declaration, TCOOMMI / jail diversion |
| Family | NAMI Texas (Family-to-Family, HelpLine), Take Time Texas respite, 2-1-1 |

## Why it's built this way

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

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Or enable GitHub Pages for this branch (Settings → Pages).

## Updating information

All content lives in **`js/data.js`**:

- `regions`: local mental health authority name/site/crisis line and coordinated entry per area
- `questions`: the questionnaire (`show(a)` hides questions that don't apply)
- `resources`: each program's text, links, and its `rule(f, a)`, which returns
  `{ lvl: 2 /* strong match */ | 1 /* worth checking */, why: [...] }` or `null` (hide)

Text can use `{n}` / `{N}` (name, "your loved one", or "you"), `{is}`, `{has}`, `{their}`, `{s}`
etc. so it reads correctly whether the user is helping someone else or themselves.

Content was reviewed in December 2026. Program pages were confirmed against official sources
(Texas HHS, TDHCA, SSA, TWC). **Local crisis numbers and websites for individual mental health
authorities should be re-checked periodically**: the statewide directory at
https://resources.hhs.texas.gov/directories/lmha is the authoritative source.

*This guide gives general information, not legal or medical advice, and cannot promise eligibility.*
