# ASM Safety Register

An offline-first app for safety inspections at artisanal and small-scale mining (ASM) sites. It scores each site and shows which one to revisit first.

**Live demo:** https://asm-safety-register-chikoma.vercel.app

![Sites ranked by urgency, each marked with a safety-sign shape](docs/screenshot.png)

## The problem

Many small mining sites have weak phone signal or none, so an inspection app that needs the internet fails where it matters most. A list of past inspections also doesn't say where to go next.

## What it does

- Works without a connection after the first visit
- Records nine safety checks per site
- Rates each site Low, Medium, High or Stop work, with a follow-up date
- Sorts sites by urgency, and marks each with a safety-sign shape as well as a colour
- Exports to CSV for Excel

## How the rating works

Each check has a weight. The score is the failed weight divided by the weight of the checks that apply. Three checks are critical: ground support, fresh air underground, and no child labour. Failing any one of them gives **Stop work**, whatever the score, because a good average must not hide a deadly hazard.

## How it works

- `src/risk.js` holds the checklist, scoring and CSV export
- `src/app.js` runs the page and saves records in the browser
- `sw.js` is a service worker that keeps a copy of the app for offline use

## Run it

```bash
npm start   # then open http://localhost:8000
npm test    # needs Node 20 or later
```

## Limits

The checklist and weights are illustrative and don't replace an official inspection. Records stay in one browser, so there is no sharing between inspectors yet. This is an independent project, not affiliated with any government or UN system.

## How it was built

Built with help from Claude, an AI assistant.
