const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    let a = await b.newPage({ viewport: { width: 1440, height: 960 } }),
      c = await b.newPage({ viewport: { width: 390, height: 844 } });
    for (let p of [a, c]) {
      p.setDefaultTimeout(6000);
      p.on("pageerror", console.log);
      await p.goto("http://127.0.0.1:3001");
      await p.waitForSelector("#list .pc-side");
      await p.screenshot({ path: p === a ? "/tmp/a.png" : "/tmp/c.png" });
    }
    const click = (p, name) =>
      p
        .getByText(name, { exact: true })
        .filter({ visible: true })
        .first()
        .click();
    await click(a, "Post a problem");
    await a.locator("dialog button.cat").first().click();
    await a.fill("[name=title]", "Private test");
    await a.fill("textarea", "Example");
    await a.selectOption("select[name=category]", "Education");
    await a.check("[name=anon]");
    await click(a, "Publish");
    await a.waitForSelector('h2 a:text("Private test")');
    await c.reload();
    await c.fill("#query", "Private test");
    await c.locator("#list h2 a").first().click();
    await click(c, "I have a solution");
    await c.locator("dialog button.cat").nth(1).click();
    await click(c, "Send request");
    await c.waitForSelector("text=Sent · Pending");
    await a.reload();
    await a.getByLabel("Connections").click();
    await click(a, "Accept");
    await a.waitForSelector("text=Received · Accepted");
    await c.reload();
    await c.getByLabel("Connections").click();
    await c.waitForSelector("text=Sent · Accepted");
    await c.evaluate(() => detail(d.posts[0].id));
    await c.fill("textarea", "Great post");
    await click(c, "Comment");
    await c.waitForSelector("text=Great post");
    assert(await c.evaluate(() => d.posts[0].person === null));
    console.log("passed");
  } finally {
    await b.close();
  }
})();
