// Layout guards: footer at the bottom of short pages, centred account content, reachable dialog buttons.
const { launch } = require("./test-browser"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
(async () => {
  const b = await launch();
  try {
    for (const [width, height] of [
      [1366, 650],
      [1920, 1000],
      [390, 760],
    ]) {
      const page = await b.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(6000);
      await page.goto(base + "/");
      await page.waitForSelector("#list .fp-bar");
      await page.click("#composer [name=title]");
      await page.click("#composer-more");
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
            // On phones the bar of five sits below the footer.
            footer: r("footer").bottom + scrollY + r("#tabbar").height,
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
    // Page switches stay fast: app files are cached, and Chrome may prepare a page on hover.
    const html = await (await fetch(base + "/about")).text();
    const files = [...html.matchAll(/(?:href|src)="(\/style\.css[^"]*)"/g)].map(
      (m) => m[1],
    );
    assert(files.length, "stylesheet link found");
    const page = await b.newPage(),
      seen = [];
    page.on("response", (r) => seen.push(r));
    await page.goto(base + "/about");
    await page.waitForLoadState("networkidle");
    const assets = seen.filter((r) =>
      /\/[\w-]+\.(js|css|woff2)(\?|$)/.test(new URL(r.url()).pathname),
    );
    for (const r of assets) {
      const url = new URL(r.url());
      assert(
        /immutable/.test(r.headers()["cache-control"] || ""),
        "long-cached: " + url.pathname + url.search,
      );
    }
    assert(
      await page.locator('script[type="speculationrules"]').count(),
      "pages are prepared on hover",
    );
    // Open and solved problems, chosen in the filter.
    const list = await b.newPage();
    list.setDefaultTimeout(6000);
    await list.goto(base + "/");
    await list.waitForSelector("#list .fp-bar");
    const count = async () => ({
      all: parseInt(await list.locator("#count").textContent()),
      shown: await list.locator("#list article.fp").count(),
      solved: await list.evaluate(
        () =>
          [...document.querySelectorAll("#list article.fp")].filter(
            (e) => d.posts.find((p) => p.id === e.dataset.id).status === "Solved",
          ).length,
      ),
    });
    const show = async (state) => {
      await list.click("#filterBtn");
      await list.selectOption("dialog [name=state]", state);
      await list.locator("dialog button", { hasText: "Apply filters" }).click();
    };
    const before = await count();
    // Problems carry no solved or unsolved label.
    assert.doesNotMatch(await list.locator("#list").innerText(), /^(un)?solved$/im);
    await show("Solved");
    const solved = await count();
    assert(solved.shown > 0 && solved.shown === solved.solved, "only solved shown");
    await show("Open");
    const open = await count();
    assert(open.shown > 0 && open.solved === 0, "only open shown");
    assert.equal(open.all + solved.all, before.all, "open + solved = all");
    // the choice survives applying other filters, and its chip clears it
    await list.click("#filterBtn");
    await list.selectOption("dialog [name=sort]", "Most discussed");
    await list.locator("dialog button", { hasText: "Apply filters" }).click();
    assert.equal((await count()).solved, 0, "still open after sorting");
    assert.equal(await list.innerText("#fcount"), "2");
    await list.getByRole("button", { name: "Remove filter: Open" }).click();
    assert.equal((await count()).all, before.all, "all shown again");
    console.log("layout-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
