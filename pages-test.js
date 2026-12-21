const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
// Demo sign-in: "Post a problem" opens the sample-member chooser; pick the first member.
async function signIn(page) {
  await page
    .getByText("Post a problem", { exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page.locator("dialog button.cat").first().click();
  await page.waitForSelector("#sidebar:not([hidden])");
  // Signing in resumes the "Post a problem" form; close it.
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { state: "hidden" });
}
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(6000);
    page.on("pageerror", (e) => {
      throw e;
    });

    // Task 1: every account route is a real, noindex page that asks signed-out visitors to sign in.
    let res = await page.goto(base + "/my-problems");
    assert.equal(res.status(), 200);
    await page.waitForSelector('#account-page[data-view="my-problems"]');
    await page.waitForFunction(() =>
      document.querySelector("#account-body")?.textContent.includes("Sign in"),
    );
    assert.match(
      await page.getAttribute('meta[name="robots"]', "content"),
      /noindex/,
    );
    res = await page.goto(base + "/members/someone");
    assert.equal(res.status(), 200);
    await page.waitForSelector('#account-page[data-view="member"]');

    // Task 2: the sidebar entries are real links, and the current page is marked.
    await page.goto(base + "/");
    await page.waitForSelector("#list .pc-side");
    await signIn(page);
    for (const href of [
      "/profile",
      "/my-problems",
      "/discussions",
      "/badges",
      "/settings",
    ])
      assert.equal(
        await page.locator('#sidebar a.rail-link[href="' + href + '"]').count(),
        1,
        href,
      );
    assert.equal(
      await page.getAttribute("#sidebar a[aria-label=Following]", "href"),
      "/following",
    );
    assert.equal(
      await page.getAttribute("#sidebar a[aria-label=Followers]", "href"),
      "/followers",
    );
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#sidebar a.rail-link");
    assert.equal(
      await page.getAttribute(
        '#sidebar a[href="/my-problems"]',
        "aria-current",
      ),
      "page",
    );
    assert.equal(
      await page.getAttribute('#sidebar a[href="/profile"]', "aria-current"),
      null,
    );

    // Task 3: form-style views render as pages, not dialogs.
    await page.goto(base + "/settings");
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("Appearance"),
    );
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page
      .locator("#account-body select")
      .first()
      .selectOption({ label: "Dark" });
    await page.locator("#account-body button.primary").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark",
    );
    await page.goto(base + "/badges");
    await page.waitForSelector("#account-body h2");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.match(await page.innerText("#account-body"), /Badges/);
    await page.goto(base + "/following");
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("Following"),
    );
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.goto(base + "/followers");
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("Followers"),
    );
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.equal(
      await page
        .locator("#account-body [aria-label=Close]")
        .isVisible()
        .catch(() => false),
      false,
    );

    // Task 4: My problems is an X-style timeline with tabs.
    await page.goto(base + "/");
    await page.waitForSelector("#list .pc-side");
    await page
      .getByText("Post a problem", { exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await page.fill("dialog [name=title]", "Pages timeline check");
    await page.fill(
      "dialog [name=body]",
      "A problem posted to test the My problems page.",
    );
    await page.selectOption("dialog [name=category]", { index: 1 });
    await page.click("dialog button.primary");
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#account-body article");
    assert.match(await page.innerText("#account-body"), /Pages timeline check/);
    assert.equal(await page.getByText("Show more").count(), 0);
    await page.getByRole("tab", { name: "Drafts" }).click();
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("No drafts yet."),
    );
    await page.goto(base + "/my-problems?tab=drafts");
    await page.waitForSelector(
      '#account-body [role=tab][aria-selected="true"]',
    );
    assert.equal(
      await page.innerText('#account-body [role=tab][aria-selected="true"]'),
      "Drafts",
    );

    // Task 5: Discussions shows each problem with the member's replies.
    await page.goto(base + "/discussions");
    await page.waitForSelector("#account-body");
    assert.doesNotMatch(await page.innerText("#account-body"), /undefined/);
    await page.goto(base + "/");
    await page.waitForSelector("#list .pc-side");
    await page.locator("#list h2 a").first().click();
    await page.waitForSelector("dialog[open] textarea[name=text]");
    await page.fill("dialog textarea[name=text]", "Pages test comment");
    await page.click("dialog button.primary");
    await page.waitForFunction(() =>
      document
        .querySelector("dialog")
        ?.textContent.includes("Pages test comment"),
    );
    await page.goto(base + "/discussions");
    await page.waitForSelector("#account-body article");
    assert.match(
      await page.innerText("#account-body .thread-replies"),
      /Pages test comment/,
    );
    assert.equal(
      (await page.getByRole("link", { name: "Open full discussion" }).count()) +
        (await page
          .getByRole("button", { name: "Open full discussion" })
          .count()) >
        0,
      true,
    );
    console.log("pages-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
