// Chromium for the tests. The sign-in box that opens on a first visit is marked as skipped, as it is for a
// returning visitor, so each test starts on the page itself. frame-test.js checks the box: newContext({ firstVisit: true }).
const { chromium } = require("playwright");
exports.launch = async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async ({ firstVisit, ...options } = {}) => {
    const context = await newContext(options);
    if (!firstVisit)
      await context.addInitScript(() => {
        try {
          if (!localStorage.getItem("onsolved-skip")) localStorage.setItem("onsolved-skip", Date.now());
        } catch {}
      });
    return context;
  };
  browser.newPage = async (options) => (await browser.newContext(options)).newPage();
  return browser;
};
