// The problem feed: posting from the page, #tags, and discussions that open inside the post.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/");
    await p.waitForSelector("#list .fp-bar");

    // Posts and the post box line up with the search row.
    const edges = await p.evaluate(() =>
      [".toolbar", "#composer", "#list .fp"].map((s) => {
        const r = document.querySelector(s).getBoundingClientRect();
        return [Math.round(r.left), Math.round(r.right)];
      }),
    );
    assert.deepEqual(edges[0], edges[1], "post box lines up with search");
    assert.deepEqual(edges[0], edges[2], "posts line up with search");

    // "Post a problem" goes to the box on this page.
    await p.click("header [data-post]");
    assert.equal(
      await p.evaluate(() => document.activeElement.name),
      "title",
    );
    assert.equal(await p.locator("dialog[open]").count(), 0);

    // Missing parts are named, one at a time.
    const box = p.locator("#composer"),
      send = box.getByRole("button", { name: "Post problem" });
    await send.click();
    assert.match(await box.locator(".error").innerText(), /title/i);
    await box.locator("[name=title]").fill("Laundry <b>machines</b> are full");
    await box
      .locator("[name=body]")
      .fill("Only #weekends are bad, C#6 and #1 are not tags. #hostel #छात्र\n#Hostel");
    await send.click();
    assert.match(await box.locator(".error").innerText(), /topic/i);
    // The topic list opens below the field, picks nothing by itself and leaves the page where it is.
    const topic = box.locator("[name=category]");
    for (const room of [420, 190]) {
      await p.evaluate((n) => {
        const r = document.querySelector("#composer [name=category]").getBoundingClientRect();
        scrollBy({ top: r.bottom - (innerHeight - n), behavior: "instant" });
      }, room);
      const before = await p.evaluate(() => scrollY),
        at = await topic.boundingBox();
      await p.mouse.move(at.x + 30, at.y + at.height / 2);
      await p.mouse.down();
      await p.waitForTimeout(350);
      await p.mouse.up();
      const list = await p.locator(".menu").boundingBox();
      assert(list.y >= at.y + at.height, "opens below");
      assert(list.y + list.height <= p.viewportSize().height, "fits on screen");
      assert.equal(await topic.inputValue(), "", "nothing picked by opening it");
      await p.mouse.move(list.x + 40, list.y + 40);
      await p.mouse.wheel(0, 3000);
      await p.waitForTimeout(150);
      await p.mouse.wheel(0, 3000);
      await p.waitForTimeout(150);
      assert.equal(await p.evaluate(() => scrollY), before, "the page stays put");
      await p.keyboard.press("Escape");
      assert.equal(await p.locator(".menu").count(), 0);
    }
    await topic.click();
    await p.locator(".menu li", { hasText: "Education" }).click();
    assert.equal(await topic.inputValue(), "Education");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.type("hous");
    await p.keyboard.press("Enter");
    assert.equal(await topic.inputValue(), "Housing");
    assert.deepEqual(await box.locator(".mirror b").allInnerTexts(), [
      "#weekends",
      "#hostel",
      "#छात्र",
      "#Hostel",
    ]);
    // More than five tags is explained, not cut silently.
    const body = await box.locator("[name=body]").inputValue();
    await box.locator("[name=body]").fill(body + " #a #b #c");
    await send.click();
    assert.match(await box.locator(".error").innerText(), /five tags/);
    await box.locator("[name=body]").fill(body);

    // A signed-out visitor signs in on posting and keeps the text.
    await box.getByText("Post anonymously").click();
    await send.click();
    await p.locator("dialog button.cat").first().click();
    const mine = p.locator("#list .fp").first();
    await mine.getByText("Laundry <b>machines</b> are full").waitFor();
    const text = await mine.innerText();
    assert.match(text, /Anonymous/);
    assert.match(text, /Only #weekends are bad, C#6 and #1 are not tags\./);
    assert.deepEqual(
      await p.evaluate(() => [d.posts[0].tags, d.posts[0].anon, d.posts[0].body]),
      [
        ["weekends", "hostel", "छात्र"],
        true,
        "Only #weekends are bad, C#6 and #1 are not tags.",
      ],
    );
    assert.equal(await box.locator("[name=title]").inputValue(), "");
    assert.equal(await box.locator("[name=anon]").isChecked(), false);

    // "More options" carries the text into the full form.
    await box.locator("[name=title]").fill("Needs more detail");
    await box.locator("[name=body]").fill("Some text #tagged");
    await box.getByRole("button", { name: "More options" }).click();
    assert.equal(
      await p.inputValue("dialog [name=title]"),
      "Needs more detail",
    );
    assert.equal(await p.inputValue("dialog [name=tags]"), "tagged");
    await p.keyboard.press("Escape");

    // The discussion opens inside the post, without leaving the page.
    const id = await p.evaluate(
      () => d.posts.find((x) => x.comments.length > 1 && !x.owner).id,
    );
    const post = p.locator(`#list .fp[data-id="${id}"]`);
    const url = p.url();
    await post.getByRole("button", { name: "Discussion" }).click();
    await post.locator(".thread").waitFor();
    assert.equal(p.url(), url);
    assert.equal(await p.locator("dialog[open]").count(), 0);
    // Typed text survives the list being redrawn.
    await post.locator(".thread .cbox textarea").first().fill("Half written");
    await p.evaluate(() => draw());
    assert.equal(
      await post.locator(".thread .cbox textarea").first().inputValue(),
      "Half written",
    );
    assert.equal(
      await p.evaluate(() => document.activeElement.value),
      "Half written",
      "the cursor stays in the box",
    );
    await post.locator(".thread .cbox textarea").first().fill("New from test");
    await post.getByRole("button", { name: "Comment", exact: true }).click();
    await post.locator(".cm").first().getByText("New from test").waitFor();
    // Reply to someone's comment, then to that reply: both stay in the same thread.
    const target = post.locator(".thread > .cm").nth(1);
    await target.getByRole("button", { name: "Reply" }).first().click();
    await target.locator(".cbox textarea").fill("A nested reply");
    await target.locator(".cbox button").click();
    const nested = target.locator(".cm");
    await nested.getByText("A nested reply").waitFor();
    await nested.getByRole("button", { name: "Reply" }).click();
    await target.locator(".cbox textarea").fill("Reply to the reply");
    await target.locator(".cbox button").click();
    await target.getByText("Reply to the reply").waitFor();
    assert.equal(await target.locator(".cm").count(), 2);
    assert.match(await target.locator(".cm").nth(1).innerText(), /Replying to/);
    assert.equal(await p.locator("dialog[open]").count(), 0);
    // Sorting
    const first = () => post.locator(".thread > .cm p").first().innerText();
    assert.equal(await first(), "New from test");
    await post.getByRole("button", { name: "Oldest" }).click();
    assert.notEqual(await first(), "New from test");
    // Closing
    await post.getByRole("button", { name: "Discussion" }).click();
    assert.equal(await post.locator(".thread").count(), 0);

    // Reactions work in place, and the other actions are in the menu.
    await post.getByRole("button", { name: "I face this too" }).click();
    await post.locator('.face.active').waitFor();
    await post.getByRole("button", { name: "More actions" }).click();
    for (const name of ["Open full page", "Needs attention", "I solved this", "Report problem"])
      assert.equal(
        await p.locator("dialog").getByRole("button", { name }).count(),
        1,
        name,
      );
    await p.locator("dialog").getByRole("button", { name: "I solved this" }).click();
    await p.waitForSelector("dialog", { state: "hidden" });
    await p.waitForFunction((i) => d.posts.find((x) => x.id === i).solved, id);

    // No sideways scrolling and no cut-off controls with a discussion open, on any width.
    await post.getByRole("button", { name: "Discussion" }).click();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 860 });
      const over = await p.evaluate(() => {
        const list = document.querySelector("#list").getBoundingClientRect();
        return [
          document.documentElement.scrollWidth > innerWidth,
          [...document.querySelectorAll("#list button,#composer button,#composer select")]
            .filter((x) => x.offsetParent && x.getBoundingClientRect().right > list.right + 13) // edge icons keep a wider tap area
            .map((x) => x.getAttribute("aria-label")),
        ];
      });
      assert.deepEqual(over, [false, []], "fits at " + width);
    }
    // On a phone the box is one line until it is used.
    const phone = await b.newPage({ viewport: { width: 390, height: 800 } });
    await phone.goto(base + "/");
    await phone.waitForSelector("#list .fp-bar");
    assert.equal(await phone.locator("#composer [name=body]").isVisible(), false);
    await phone.click("#composer [name=title]");
    assert.equal(await phone.locator("#composer [name=body]").isVisible(), true);
    // Sorting and topics stay on one line each and can be swiped.
    for (const row of ["#tabs", "#chips"]) {
      const r = await phone.locator(row).evaluate((e) => ({
        lines: new Set([...e.children].map((x) => x.offsetTop)).size,
        swipes: getComputedStyle(e).overflowX,
      }));
      assert.deepEqual(r, { lines: 1, swipes: "auto" }, row);
    }
    await phone.locator("#chips button", { hasText: "More" }).click();
    assert(await phone.getByRole("button", { name: "Logistics" }).isVisible());
    assert.deepEqual(errors, []);
    console.log("feed-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
