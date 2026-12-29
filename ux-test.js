const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(5000);
    await p.goto("http://127.0.0.1:3001");
    await p.waitForSelector("#list .fp-bar");
    for (const width of [320, 375, 390, 768, 980, 1024, 1440]) {
      await p.setViewportSize({ width, height: width === 390 ? 844 : 960 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      );
      if ([390, 1440].includes(width))
        await p.screenshot({ path: "/tmp/unsolved-" + width + ".png" });
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await p.locator("input[list], datalist").count(), 0);
    assert.equal(await p.locator("#how").count(), 0);
    // Simulate a new community without writing fixtures to the database.
    await p.evaluate(() => {
      window.allPosts = d;
      d = { ...d, posts: d.posts.slice(0, 1) };
      draw();
    });
    assert.equal(await p.locator(".sc.example").count(), 2);
    assert.equal(await p.locator("#list .fp").count(), 1);
    await p.click(".dots button:nth-child(2)");
    await p.waitForSelector('.sc.example[data-pos="0"]:not([inert])');
    await p.evaluate(() => {
      d = window.allPosts;
      delete window.allPosts;
      draw();
    });
    await p.fill("#q", "pharmacy");
    assert.equal(await p.inputValue("#query"), "pharmacy");
    await p.click("#go");
    await p.waitForSelector("#finder-problems .member-hit");
    await p.click("dialog [aria-label=Close]");
    await p.click("#filterBtn");
    await p.selectOption("dialog select[name=category]", "Healthcare");
    await p.click("dialog button.primary");
    await p.click("#list h2 a");
    await p.waitForSelector("#list .thread");
    await p.click("#go");
    await p.click("#finder-problems .member-hit");
    await p.waitForSelector("dialog.drawer");
    await p.click("dialog [aria-label=Expand]");
    await p.waitForSelector("dialog.reader");
    const link = p.url();
    assert(new URL(link).pathname.startsWith("/problems/"));
    await p.goBack();
    await p.waitForSelector("dialog.drawer");
    await p.goBack();
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.equal(await p.inputValue("#query"), "pharmacy");
    await p.goto(link);
    await p.waitForSelector("dialog.reader");
    await p.keyboard.press("Escape");
    await p.click('a[href="/how-it-works"]');
    await p.waitForSelector("#how h1");
    assert.equal(await p.locator("#how .how-steps li").count(), 4);
    assert.equal(await p.locator(".hero, #problems").count(), 0);
    await p.click("#nav-about");
    await p.waitForSelector("#view-about h1");
    await p.click(".links a[href='/#problems']");
    await p.waitForSelector("#list .fp-bar");
    let n = 0;
    await p.route("**/api", async (route) => {
      const op = route.request().postDataJSON().op;
      await new Promise((r) => setTimeout(r, 500));
      if (op === "feedback" && ++n === 1) return route.abort();
      await route.continue();
    });
    await p.click("#feedback");
    await p.locator("dialog .cat").first().click();
    await p.waitForSelector("dialog .cat[aria-busy]");
    await p.fill("dialog textarea", "Please keep my text");
    const send = p.getByRole("button", { name: "Send feedback" });
    const size = await send.boundingBox();
    await send.click();
    assert(await send.isDisabled());
    assert.equal(await send.getAttribute("aria-busy"), "true");
    assert.equal(size.width, (await send.boundingBox()).width);
    await p.waitForSelector(".error:not(:empty)");
    assert.equal(await p.inputValue("dialog textarea"), "Please keep my text");
    await send.click();
    await p.waitForSelector("output:text('Thanks for sharing')");
    assert.equal(n, 2);
    await p.click("#composer-more");
    await p.fill("dialog input[name=title]", "Local draft");
    await p.fill("dialog textarea", "Preview test");
    await p.click("#preview summary");
    await p.waitForSelector("#preview article p:text('Preview test')");
    await p.keyboard.press("Escape");
    await p.click("#composer-more");
    assert.equal(await p.inputValue("dialog input[name=title]"), "Local draft");
    console.log("Widths, button state, feedback failure and retry passed");
  } finally {
    await b.close();
  }
})();
