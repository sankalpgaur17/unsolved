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
      await p.waitForSelector("#list .fp-bar");
      await p.screenshot({ path: p === a ? "/tmp/a.png" : "/tmp/c.png" });
    }
    const click = (p, name) =>
      p
        .getByText(name, { exact: true })
        .filter({ visible: true })
        .first()
        .click();
    await click(a, "Post a problem");
    await a.keyboard.type("Private test");
    await a.fill("#composer [name=body]", "Example");
    await a.selectOption("#composer [name=category]", "Education");
    await click(a, "Post anonymously");
    await click(a, "Post problem");
    await a.locator("dialog button.cat").first().click();
    await a.waitForSelector('h2 a:text("Private test")');
    // first problem: a one-time feedback card appears and can be answered
    await a.waitForSelector("#fb-ask");
    assert.match(await a.innerText("#fb-ask"), /first problem/);
    await a.click('#fb-ask .scale button[data-n="5"]');
    await a.fill("#fb-ask textarea", "Easy");
    await a.click("#fb-ask .primary");
    await a.waitForSelector("#fb-ask", { state: "detached" });
    await c.reload();
    await c.fill("#query", "Private test");
    await c.locator("#list h2 a").first().click();
    await c.waitForSelector("#list .thread");
    assert.equal(await c.locator("#list button.person").count(), 0);
    assert.doesNotMatch(
      await c.innerText("#list"),
      /Connect|Follow|solution request/,
    );
    await c.fill("#list .thread textarea", "Great post");
    await click(c, "Comment");
    await c.locator("dialog button.cat").nth(1).click();

    await c.waitForSelector("text=Great post");
    // first comment: the same card, once (the demo member may already have older comments, so make this their only one)
    await c.evaluate(() => {
      d.posts.flatMap((p) => p.comments).forEach((x) => (x.mine = x.text === "Great post"));
      d.posts.forEach((p) => (p.owner = false));
      localStorage.removeItem("unsolved-feedback-asked:" + d.me);
      maybeAskFeedback("comment");
    });
    await c.waitForSelector("#fb-ask");
    assert.match(await c.innerText("#fb-ask"), /first comment/);
    await c.evaluate(() => maybeAskFeedback("comment"));
    await c.waitForTimeout(1800);
    assert.equal(await c.locator("#fb-ask").count(), 1, "asked only once per member");
    assert(await c.evaluate(() => d.posts[0].person === null));
    console.log("passed");
  } finally {
    await b.close();
  }
})();
