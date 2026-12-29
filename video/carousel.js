// Renders carousel.html to out/carousel/01.png ... (2160x2700) and one PDF for LinkedIn. Usage: node video/carousel.js
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const out = path.resolve(__dirname, "out/carousel");
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium", args: ["--no-sandbox"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  await p.goto("file://" + path.resolve(__dirname, "carousel.html"));
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  // no words may run off a slide or out of the box they sit in
  const bad = await p.evaluate(() => [...document.querySelectorAll(".s :is(h2,.sub,.pill,.row b,.row small)")].filter((e) => { const r = e.getBoundingClientRect(), s = e.closest(".s").getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 && e.clientWidth || r.right > s.right || r.bottom > s.bottom; }).map((e) => e.textContent.slice(0, 40)));
  if (bad.length) console.log("overflow:", bad);
  const files = [];
  for (const [i, s] of (await p.$$(".s")).entries()) {
    const f = path.join(out, `0${i + 1}.png`);
    await s.screenshot({ path: f });
    files.push(f);
  }
  const d = await b.newPage();
  await d.setContent(`<style>@page{size:1080px 1350px;margin:0}body{margin:0}img{display:block;width:1080px;height:1350px;break-after:page}img:last-child{break-after:auto}</style>` + files.map((f) => `<img src="data:image/png;base64,${fs.readFileSync(f, "base64")}">`).join(""));
  await d.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await d.pdf({ path: path.join(out, "onsolved-carousel.pdf"), width: "1080px", height: "1350px", printBackground: true });
  await b.close();
})();
