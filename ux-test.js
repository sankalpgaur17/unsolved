const { launch } = require("./test-browser");
const assert = require("node:assert/strict");
(async () => {
  const b = await launch();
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
    // Words in any order find a problem; when nothing has them all, the closest problems are shown.
    await p.fill("#query", "pharmacy");
    await p.waitForSelector(".searching #list .fp");
    assert.match(await p.innerText("#count"), /^\d+ problems?$/);
    await p.fill("#query", "pharmacy zebra");
    assert.match(await p.innerText("#count"), /closest/);
    assert((await p.locator("#list .fp").count()) > 0);
    await p.fill("#query", "pharmacy");
    await p.click("#filterBtn");
    await p.selectOption("dialog select[name=category]", "Healthcare");
    await p.click("dialog button.primary");
    await p.click("#list h2 a");
    await p.waitForSelector("#list .thread");
    await p.click("#clearSearch");
    await p.click("#trending a");
    await p.waitForSelector("dialog.drawer");
    await p.click("dialog [aria-label=Expand]");
    await p.waitForSelector("dialog.reader");
    const link = p.url();
    assert(new URL(link).pathname.startsWith("/problems/"));
    await p.goBack();
    await p.waitForSelector("dialog.drawer");
    await p.goBack();
    await p.waitForSelector("dialog", { state: "hidden" });
    await p.goto(link);
    await p.waitForSelector("dialog.reader");
    await p.keyboard.press("Escape");
    await p.click('#sidebar a[href="/how-it-works"]');
    await p.waitForSelector("#how h1");
    assert.equal(await p.locator("#how .how-steps li").count(), 4);
    assert.equal(await p.locator("#view-home").count(), 0);
    await p.click('#sidebar a[href="/about"]');
    await p.waitForSelector("#view-about h1");
    await p.click('#sidebar .rail-link[href="/"]');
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
