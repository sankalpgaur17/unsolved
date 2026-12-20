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
    await p.goto("http://localhost:3001");
    await p.waitForSelector("#list .meta");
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
    await p.fill("textarea", "Please keep my text");
    const send = p.getByRole("button", { name: "Send feedback" });
    const size = await send.boundingBox();
    await send.click();
    assert(await send.isDisabled());
    assert.equal(await send.getAttribute("aria-busy"), "true");
    assert.equal(size.width, (await send.boundingBox()).width);
    await p.waitForSelector(".error:not(:empty)");
    assert.equal(await p.inputValue("textarea"), "Please keep my text");
    await send.click();
    await p.waitForSelector("output:text('Thanks for sharing')");
    assert.equal(n, 2);
    console.log("Widths, button state, feedback failure and retry passed");
  } finally {
    await b.close();
  }
})();
