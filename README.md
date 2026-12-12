# 🔥 RoastMyPage

Paste your landing page URL. Get a brutally honest roast, a conversion
score (0–100 + letter grade), and a concrete fix list in 30 seconds.

Built in 7 days for [Merry Shipmas](https://merryshipmas.com) 🎄
(Open Build + Nebius Power-Up). Roast the page, never the person.

## How it works

- `index.html` — the whole frontend, no build step.
- `api/roast.js` — a serverless function that fetches the target page
  server-side (no CORS drama), then runs conversion heuristics:
  HTTPS, title, meta description, single outcome-driven H1, clear CTA,
  social proof, pricing signal, Open Graph, viewport, favicon,
  image alt text, content depth, and load weight.
- Failed checks become roast lines + an ordered fix list. Passed
  checks earn the score.

No API keys, no accounts, no tracking. Results are cached 5 minutes.

## Run locally

```bash
npx vercel dev
```

## Roadmap

- [ ] AI-written roasts (OpenAI / Nebius Token Factory) behind the same API shape
- [ ] Screenshot-based above-the-fold analysis
- [ ] Shareable score cards
- [ ] Score history per URL

## License

MIT
