// RoastMyPage API — fetches a landing page, runs conversion heuristics,
// returns a score, roast lines, and a concrete fix list.
// No LLM key required for v1; swap in an AI model later behind the same shape.

const UA =
  "Mozilla/5.0 (compatible; RoastMyPage/1.0; +https://github.com/leethoneid/roastmypage)";

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function pick(re, s) {
  const m = s.match(re);
  return m ? m[1].trim() : "";
}

function analyze(url, html, status, ms, bytes) {
  const text = stripTags(html);
  const lower = text.toLowerCase();
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i, html);
  const metaDesc = pick(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i,
    html
  ) || pick(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i, html);
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    stripTags(m[1])
  );
  const buttons = [...html.matchAll(/<(?:button|a)[^>]*>([\s\S]*?)<\/(?:button|a)>/gi)]
    .map((m) => stripTags(m[1]))
    .filter((t) => t.length > 1 && t.length < 60);
  const ctaWords = [
    "get started", "start", "try", "sign up", "signup", "join", "buy",
    "download", "book", "claim", "free", "create", "launch", "subscribe",
  ];
  const ctas = buttons.filter((b) =>
    ctaWords.some((w) => b.toLowerCase().includes(w))
  );
  const imgs = [...html.matchAll(/<img[^>]*>/gi)].map((m) => m[0]);
  const imgsNoAlt = imgs.filter((t) => !/alt=["'][^"']+["']/i.test(t)).length;
  const hasOg = /property=["']og:title["']/i.test(html);
  const hasViewport = /name=["']viewport["']/i.test(html);
  const hasFavicon = /rel=["'][^"']*icon["']/i.test(html);
  const socialProof = [
    "testimonial", "trusted by", "customers", "users love", "★", "⭐",
    "reviews", "featured in", "join ", "loved by",
  ].some((w) => lower.includes(w));
  const pricing = /(\$\d|pricing|per month|\/mo\b|free plan)/i.test(text);
  const faq = /(faq|frequently asked)/i.test(lower);
  const words = text ? text.split(" ").length : 0;
  const https = url.startsWith("https://");

  const checks = [];
  const add = (id, ok, points, roast, fix) =>
    checks.push({ id, ok, points, roast, fix });

  add("https", https, 8,
    "No HTTPS. Browsers literally warn people away from your page before they read a word.",
    "Serve the page over HTTPS (free with Let's Encrypt / your host).");
  add("title", title.length >= 10 && title.length <= 70, 10,
    title
      ? `Your title is ${title.length} characters of missed opportunity: "${title.slice(0, 60)}".`
      : "No title tag. Google doesn't know what you are, and neither do visitors.",
    "Write a 10–70 character title that says what it is and who it's for.");
  add("meta", metaDesc.length >= 50, 8,
    "No meta description worth reading. Search results are showing whatever random text they grabbed.",
    "Add a 120–160 character meta description with the outcome and a call to action.");
  add("h1", h1s.length === 1 && h1s[0].length >= 8, 14,
    h1s.length === 0
      ? "No H1 headline. Visitors land, squint, and leave. Three seconds, gone."
      : h1s.length > 1
        ? `${h1s.length} H1 headlines fighting each other. Pick one promise and commit.`
        : `Your headline "${h1s[0].slice(0, 60)}" doesn't say what changes for the visitor.`,
    "One H1 that states the outcome for a specific person, e.g. 'Turn X into Y in Z minutes'.");
  add("cta", ctas.length >= 1, 16,
    "No clear call to action. People can't buy what they can't find the button for.",
    "Add one obvious primary button above the fold: 'Get started free', 'Try it now'.");
  add("social", socialProof, 12,
    "Zero social proof. You're asking strangers to trust you on vibes alone.",
    "Add one testimonial, a user count, or logos — anything that proves a human used this.");
  add("pricing", pricing, 8,
    "No pricing signal anywhere. Visitors assume it's expensive and bounce to a competitor who shows a number.",
    "Show a starting price or 'Free to start' near the CTA.");
  add("og", hasOg, 6,
    "No Open Graph tags. Every share of your link looks like a broken text message.",
    "Add og:title, og:description, og:image so shares look intentional.");
  add("viewport", hasViewport, 6,
    "No viewport meta. On phones your page renders like a shrunken desktop site from 2009.",
    "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">.");
  add("favicon", hasFavicon, 4,
    "No favicon. Your tab is a blank page icon next to 30 other blank page icons.",
    "Add a favicon so your tab is recognizable.");
  add("alt", imgs.length === 0 || imgsNoAlt / imgs.length < 0.5, 4,
    `${imgsNoAlt} of ${imgs.length} images have no alt text. Screen readers and Google see nothing.`,
    "Add descriptive alt text to your images.");
  add("depth", words >= 150, 4,
    `Only ~${words} words on the page. That's not a landing page, that's a sticky note.`,
    "Add sections that answer: what, who, how it works, proof, price, FAQ.");
  add("speed", ms < 2500 && bytes < 1500000, 6,
    `Page took ${(ms / 1000).toFixed(1)}s and ${(bytes / 1024).toFixed(0)}KB of HTML. Slow pages don't convert, they evaporate.`,
    "Trim heavy scripts/images; aim for first paint under 2 seconds.");

  const max = checks.reduce((a, c) => a + c.points, 0);
  const got = checks.filter((c) => c.ok).reduce((a, c) => a + c.points, 0);
  const score = Math.round((got / max) * 100);
  const failed = checks.filter((c) => !c.ok).sort((a, b) => b.points - a.points);

  const grade =
    score >= 85 ? "S" : score >= 70 ? "A" : score >= 55 ? "B" :
    score >= 40 ? "C" : score >= 25 ? "D" : "F";
  const verdict =
    score >= 85 ? "Annoyingly solid. I came to roast and found a working landing page."
    : score >= 70 ? "Decent bones. A few leaks between visitors and the buy button."
    : score >= 55 ? "It exists, it loads, it almost persuades. Almost."
    : score >= 40 ? "This page is doing cardio: lots of effort, going nowhere."
    : score >= 25 ? "Visitors are bouncing so hard they need helmets."
    : "This isn't a landing page, it's a witness protection program for your product.";

  // JS-rendered shell detection: lots of script, almost no readable text.
  // The roast can only judge the HTML shell, not the rendered app — say so.
  const scriptBytes = [...html.matchAll(/<script[\s\S]*?<\/script>/gi)]
    .reduce((a, m) => a + m[0].length, 0);
  const jsShell =
    words < 60 &&
    (scriptBytes > html.length * 0.4 ||
      /id=["'](root|app|__next)["']/i.test(html) ||
      /__NEXT_DATA__|window\.__NUXT__|data-reactroot/i.test(html));
  const warning = jsShell
    ? "Heads up: this page looks JavaScript-rendered — the HTML shell has almost no readable text, so I graded the shell (title, meta, structure), not your rendered copy. Scores for headline/CTA/content may be unfair. For a true roast, server-render your landing page (also better for Google and link previews)."
    : null;

  return {
    url, status, score, grade, verdict, warning,
    title: title || null,
    headline: h1s[0] || null,
    stats: { words, images: imgs.length, ctas: ctas.slice(0, 5), loadMs: ms, htmlKB: Math.round(bytes / 1024) },
    roasts: failed.slice(0, 5).map((c) => c.roast),
    fixes: failed.slice(0, 6).map((c) => c.fix),
    passed: checks.filter((c) => c.ok).map((c) => c.id),
  };
}

export default async function handler(req, res) {
  const raw = (req.query && req.query.url) || "";
  let url;
  try {
    url = new URL(raw.startsWith("http") ? raw : "https://" + raw);
    if (!/^https?:$/.test(url.protocol)) throw new Error("bad protocol");
  } catch {
    return res.status(400).json({ error: "Give me a real URL, like https://yourproduct.com" });
  }
  // Basic SSRF guard: no localhost / private ranges
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(url.hostname)) {
    return res.status(400).json({ error: "I roast public landing pages, not your router." });
  }
  const t0 = Date.now();
  try {
    const r = await fetch(url.toString(), {
      headers: { "user-agent": UA, accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    const html = (await r.text()).slice(0, 2000000);
    const result = analyze(r.url || url.toString(), html, r.status, Date.now() - t0, html.length);
    res.setHeader("cache-control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json(result);
  } catch (e) {
    return res.status(502).json({
      error: "Couldn't fetch that page. It might block bots, be down, or need JavaScript to exist — all roast-worthy, but I need HTML to work with.",
    });
  }
}
