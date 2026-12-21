// Renders poster.html to out/launch-poster.png (2160x2160). Usage: node video/poster.js
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium", args: ["--no-sandbox"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 2 });
  await p.goto("file://" + path.resolve(__dirname, "poster.html"));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await p.screenshot({ path: path.resolve(__dirname, "out/launch-poster.png") });
  await b.close();
})();
