// Captures real screens of the site (demo mode, sample members) for the launch film.
// Usage: PORT=3001 DEMO_MODE=1 DB=film.db SMTP_URL= node server.js &  then  node video/sample-problems.js film.db  and  node video/capture.js
const { chromium } = require("playwright"),
  path = require("node:path");
const base = "http://127.0.0.1:3001", out = path.join(__dirname, "shots");
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] });
  const page = await b.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(8000);
  // name captures on the command line to refresh only those
  const only = process.argv.slice(2);
  const shot = async (name, opts = {}) => { if (only.length && !only.includes(name)) return; await page.waitForTimeout(800); await page.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 90, ...opts }); };
  await page.goto(base + "/");
  await shot("home-out");
  await page.getByRole("button", { name: "Sign in" }).first().click();
  await page.locator("dialog button.cat").first().click();
  await page.waitForSelector("#rail-toggle:not([hidden])");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { state: "hidden" });
  await page.goto(base + "/");
  await page.waitForSelector("#list h2 a");
  await shot("home-in");
  await page.locator("#list").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelector("#list").scrollIntoView({ block: "start" }));
  await shot("repo");
  await page.evaluate(() => scrollTo(0, 0));
  // The free listing offer is temporary, so it is left out of the shots.
  // unsolved is the first product in Just Shipped; the scroller is frozen so both themes line up exactly.
  await page.addStyleTag({ content: ".marquee-track{animation:none!important}.showcase strong{display:none}" });
  await page.evaluate(() => {
    const slot = document.querySelector(".marquee .slot");
    slot.classList.remove("empty");
    slot.innerHTML = '<img src="/logo.svg" width="48" height="48"><span>unsolved</span>';
  });
  await shot("home-full", { fullPage: true });
  await page.locator("#theme").click();
  await page.mouse.move(0, 400);
  await shot("home-dark", { fullPage: true });
  console.log(await page.evaluate(() => Object.fromEntries(["#theme", ".showcase", ".marquee .slot", "#list", ".hero"].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return [s, r && [r.x, r.y + scrollY, r.width, r.height].map(Math.round)]; }))));
  await page.locator("#theme").click();
  await page.locator("#list article, #list > *").first().waitFor();
  // The feed for the film: narrower, so posts read well, with one discussion closed and open in both themes.
  const feed = await b.newPage({ viewport: { width: 970, height: 760 }, deviceScaleFactor: 2 });
  await feed.context().addCookies(await page.context().cookies());
  await feed.goto(base + "/");
  await feed.waitForSelector("#composer .fp-pic img, #composer img");
  await feed.addStyleTag({ content: ".marquee-track{animation:none!important}.showcase strong{display:none}*{transition:none!important;caret-color:transparent!important}" });
  await feed.evaluate(() => {
    const slot = document.querySelector(".marquee .slot");
    slot.classList.remove("empty");
    slot.innerHTML = '<img src="/logo.svg" width="48" height="48"><span>unsolved</span>';
  });
  const talk = feed.locator("#list .fp", { hasText: "Duplicate photos" });
  const box = (el) => el.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map((v) => +v.toFixed(2)); });
  const snap = async (name) => { await feed.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); await feed.mouse.move(0, 700); await feed.waitForTimeout(500); await feed.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 92, fullPage: true, clip: { x: 0, y: 0, width: 970, height: 3200 } }); };
  const geo = {};
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await feed.locator("#theme").click();
    await snap("feed-" + mode);
    geo.theme = await box(feed.locator("#theme"));
    geo.talk = await box(talk.locator(".talk"));
    geo.closed = await box(talk);
    geo.bar = await box(talk.locator(".fp-bar"));
    geo.browse = await box(feed.locator("#problems"));
    geo.header = await box(feed.locator("body > header"));
    await talk.locator(".talk").click();
    await snap("feed-" + mode + "-open");
    geo.open = await box(talk);
    await talk.locator(".talk").click();
  }
  console.log("feed", JSON.stringify(geo));
  // the discussion page of the duplicate photos problem (real sample comments)
  await page.goto(base + (await page.locator("#list h2 a", { hasText: "Duplicate photos" }).first().getAttribute("href")));
  await shot("problem");
  await page.goto(base + "/profile");
  await shot("profile");
  await shot("profile-full", { fullPage: true });
  await page.goto(base + "/badges");
  await shot("badges");
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
