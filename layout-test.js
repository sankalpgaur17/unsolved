// Layout guards: footer at the bottom of short pages, centred account content, reachable dialog buttons.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const [width, height] of [
      [1366, 650],
      [1920, 1000],
      [390, 760],
    ]) {
      const page = await b.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(6000);
      await page.goto(base + "/");
      await page.locator("[data-post]:visible").first().click();
      await page.locator("dialog button.cat").first().click();
      // Signing in resumes the post form: its buttons must be visible without scrolling.
      await page.waitForSelector("dialog[open] textarea");
      await page.waitForTimeout(400);
      for (const name of ["Save draft", "Publish"]) {
        const box = await page
          .locator("dialog button", { hasText: name })
          .boundingBox();
        const dlg = await page.locator("dialog").boundingBox();
        assert(
          box.y + box.height <= Math.min(height, dlg.y + dlg.height) + 1,
          `${name} visible at ${width}x${height}`,
        );
      }
      await page.keyboard.press("Escape");
      for (const path of ["/profile", "/settings", "/badges"]) {
        await page.goto(base + path);
        await page.waitForSelector("#account-body > *");
        await page.waitForTimeout(300);
        const m = await page.evaluate(() => {
          const r = (s) => document.querySelector(s).getBoundingClientRect();
          const wrap = r("#account-page"),
            body = r("#account-body");
          return {
            footer: r("footer").bottom + scrollY,
            vh: innerHeight,
            left: body.left - wrap.left,
            right: wrap.right - body.right,
          };
        });
        assert(
          m.footer >= m.vh - 1,
          `footer reaches the bottom on ${path} at ${width}: ${JSON.stringify(m)}`,
        );
        assert(
          Math.abs(m.left - m.right) < 2,
          `${path} content is centred at ${width}: ${JSON.stringify(m)}`,
        );
      }
      await page.close();
    }
    console.log("layout-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
