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
    console.log("pages-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
