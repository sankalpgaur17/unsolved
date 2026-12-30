// The frame around the pages: the sign-in box on a first visit, one search, the phone bar and the new tabs.
const { launch } = require("./test-browser"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
(async () => {
  const b = await launch();
  try {
    const c = await b.newContext({ firstVisit: true, viewport: { width: 1268, height: 628 } }),
      p = await c.newPage(),
      errors = [];
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => errors.push(e.message));
    // Never over a problem someone opened from a search engine.
    const id = (await (await p.request.post(base + "/api", { data: {} })).json()).posts.find((x) => !x.draft).id;
    await p.goto(base + "/problems/" + id);
    await p.waitForSelector("dialog.reader");
    assert.equal(await p.locator(".signin").count(), 0);
    // The home page offers sign-in once; skipping is remembered.
    await p.goto(base + "/");
    await p.waitForSelector("dialog.signin[open]");
    assert.match(await p.innerText("dialog"), /Got a problem\?\s+Get it onsolved\./);
    assert.equal(await p.evaluate(() => document.activeElement.tagName), "DIALOG", "no keyboard pops up");
    await p.getByRole("button", { name: "Skip sign in" }).click();
    await p.waitForSelector("dialog", { state: "hidden" });
    await p.reload();
    await p.waitForSelector("#list .fp-bar");
    await p.waitForTimeout(300);
    assert.equal(await p.locator("dialog[open]").count(), 0, "stays away after Skip");
    await p.evaluate(() => localStorage.setItem("onsolved-skip", Date.now() - 8 * 86400000));
    await p.reload();
    await p.waitForSelector("dialog.signin[open]");
    await p.keyboard.press("Escape");
    // The logo is an SVG image that loads, with its own version for dark screens.
    const mark = () => p.locator("header .mark").evaluate((e) => [getComputedStyle(e).content, e.naturalWidth > 0]);
    assert.deepEqual(await mark(), [`url("${base}/logo.svg")`, true]);
    await p.getByRole("button", { name: "Dark mode" }).click();
    assert.equal((await mark())[0], `url("${base}/logo-dark.svg")`);
    assert.equal((await p.request.get(base + "/logo-dark.svg")).status(), 200);
    await p.reload();
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "dark");
    await p.waitForSelector("#list .fp-bar");
    await p.getByRole("button", { name: "Light mode" }).click();
    // Topics on the right filter the list; pressing one again clears it.
    await p.locator("#topics button", { hasText: "Healthcare" }).click();
    assert.equal(await p.locator('#topics [aria-pressed="true"]').innerText(), "Healthcare");
    assert(await p.evaluate(() => [...document.querySelectorAll("#list .fp")].every((e) => post(e.dataset.id).category === "Healthcare")));
    await p.locator("#topics button", { hasText: "Healthcare" }).click();
    await p.click("#topics-more");
    assert(await p.locator("#topics button", { hasText: "Logistics" }).isVisible());
    // Following: only problems by people this member follows.
    assert.equal(await p.locator("#tabs button").count(), 3);
    await p.evaluate(() => enter({ index: 5 }));
    await p.locator("#tabs button", { hasText: "Following" }).click();
    await p.getByText("Problems from people you follow appear here").waitFor();
    await p.evaluate(() => api({ op: "member", id: 1, action: "follow" }));
    await p.waitForSelector("#list .fp");
    assert(await p.evaluate(() => [...document.querySelectorAll("#list .fp")].every((e) => post(e.dataset.id).person.i === 1)));
    // Build this
    const first = p.locator("#list .fp").first();
    await first.getByRole("button", { name: "Build this" }).click();
    await first.locator(".build.active").waitFor();
    assert.match(await first.locator(".build").innerText(), /^\d+\s*building$/);
    // Saved has its own page.
    const saved = await first.locator("h2").innerText();
    await first.getByRole("button", { name: "Save problem" }).click();
    await first.locator('[aria-label="Save problem"].active').waitFor();
    await p.locator('#sidebar a[href="/saved"]').click();
    await p.waitForSelector("#account-body article");
    assert((await p.innerText("#account-body")).includes(saved));
    // A topic chosen on another page opens on the home page.
    await p.locator("#account-body .category").first().click();
    await p.waitForURL("**/?topic=*");
    await p.waitForSelector("#active button");
    // Phones: the bar at the bottom, no right column, nothing too wide.
    for (const width of [320, 390]) {
      await p.setViewportSize({ width, height: 760 });
      await p.goto(base + "/");
      await p.waitForSelector("#list .fp-bar");
      assert.equal(await p.locator(".discover").isVisible(), false);
      assert.equal(await p.locator("#tabbar > *").count(), 5);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const cut = await p.evaluate(() => [...document.querySelectorAll("#list .fp-bar")].some((e) => e.scrollWidth > e.clientWidth + 14));
      assert.equal(cut, false, "actions fit at " + width);
    }
    await p.locator("#tabbar .plus").click();
    assert.equal(await p.evaluate(() => document.activeElement.name), "title");
    await p.click("#alerts");
    await p.getByRole("heading", { name: "Notifications" }).waitFor();
    assert.deepEqual(errors, []);
    console.log("frame-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
