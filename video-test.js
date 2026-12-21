const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const url = "file://" + __dirname + "/video/index.html";
const sections = [];
const test = (name, fn) => sections.push([name, fn]);
// Visible text helper: text of elements whose own opacity chain is above 0.5.
const vis = () =>
  [...document.querySelectorAll("#stage *")]
    .filter((e) => e.children.length === 0 && e.textContent.trim())
    .filter((e) => {
      let o = 1;
      for (let n = e; n && n.id !== "stage"; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
        o *= parseFloat(cs.opacity);
      }
      return o > 0.5;
    })
    .map((e) => e.textContent.trim())
    .join(" | ");

const flat = (s) => s.replace(/ \| /g, " ");
test("scenes 1-2", async (page, at) => {
  const p1 = flat(await at(1.0));
  assert(
    /^Problem is/.test(p1) && !p1.includes("problem."),
    "partial typing: " + p1,
  );
  assert.equal(flat(await at(2.5)), "Problem is the problem.");
  await at(3.8);
  assert(
    await page.evaluate(
      () =>
        parseFloat(
          getComputedStyle(document.querySelector("#q-mark")).opacity,
        ) > 0.95,
    ),
  );
  assert.equal(flat(await at(3.8)), "Problem is the");
  assert(flat(await at(6.5)).includes("Finding a problem worth solving is getting difficult."));
  assert(flat(await at(8.8)).includes("Everything is scattered."));
  assert(
    (await page.evaluate(
      () =>
        [...document.querySelectorAll(".frag")].filter(
          (e) => parseFloat(getComputedStyle(e).opacity) > 0.5,
        ).length,
    )) >= 8,
  );
  await at(9.9);
  assert(
    await page.evaluate(() =>
      [...document.querySelectorAll(".frag")].every(
        (e) => parseFloat(getComputedStyle(e).opacity) < 0.3,
      ),
    ),
  );
});
test("scene 3 logo morph", async (page, at) => {
  const info = () =>
    page.evaluate(() => {
      const ring = document.querySelector("#ring"), dot = document.querySelector("#l-dot");
      const L = ring.getTotalLength();
      const off = parseFloat(getComputedStyle(ring).strokeDashoffset);
      const d = dot.getBoundingClientRect(), m = document.querySelector("#l-mark").getBoundingClientRect();
      const w = document.querySelector("#l-word").getBoundingClientRect();
      return { frac: off / L, fill: getComputedStyle(dot).fill, dx: d.x + d.width / 2, dy: d.y + d.height / 2,
        m: [m.x, m.y, m.right, m.bottom], w: [w.x, w.y, w.right, w.bottom],
        wop: parseFloat(getComputedStyle(document.querySelector("#l-word")).opacity) };
    });
  assert(flat(await at(10.3)).includes("unsolved"));
  let i = await info();
  assert(i.frac > 0.9, "ring barely drawn at 10.3: " + i.frac);
  await at(11.8);
  i = await info();
  assert(i.frac > 0.05 && i.frac < 0.95, "mid-morph ring: " + i.frac);
  assert(i.fill !== "rgb(200, 116, 26)" && i.fill !== "rgb(31, 78, 121)", "mid-morph dot colour: " + i.fill);
  await at(13.9);
  i = await info();
  assert(Math.abs(i.frac) < 0.01, "ring complete: " + i.frac);
  assert.equal(i.fill, "rgb(200, 116, 26)");
  const mk = await page.evaluate(() => { const r = document.querySelector("#l-mark").getBoundingClientRect(); return [r.x, r.y, r.width]; });
  const ex = mk[0] + (31.5 / 40) * mk[2], ey = mk[1] + (8.5 / 40) * mk[2];
  assert(Math.abs(i.dx - ex) < 2 && Math.abs(i.dy - ey) < 2, `dot at ${i.dx},${i.dy} want ${ex},${ey}`);
  assert(i.wop > 0.95, "wordmark visible");
  assert(i.w[1] >= i.m[3] - 1 || i.w[3] <= i.m[1] + 1, "wordmark does not overlap the mark");
});
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await b.newPage({ viewport: { width: 1080, height: 1080 } });
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    page.on("pageerror", (e) => {
      throw e;
    });
    await page.goto(url);
    await page.evaluate(() => window.ready);
    const at = async (t) => {
      await page.evaluate((t) => seek(t), t);
      return page.evaluate(vis);
    };
    // Task 1: engine.
    assert.equal(await page.evaluate(() => DURATION), 42);
    const box = await page.evaluate(() => {
      const r = document.querySelector("#stage").getBoundingClientRect();
      return [r.width, r.height];
    });
    assert.deepEqual(box, [1080, 1080]);
    await page.evaluate(() => {
      seek(-5);
      seek(500);
    });
    assert.equal(
      await page.evaluate(() => document.fonts.check("600 40px Geist")),
      true,
    );
    assert(
      requests.every((u) => u.startsWith("file:")),
      "no network: " + requests.filter((u) => !u.startsWith("file:")),
    );
    const hash = async (t) => {
      await page.evaluate((t) => seek(t), t);
      return crypto
        .createHash("md5")
        .update(
          await page.evaluate(() => document.querySelector("#stage").innerHTML),
        )
        .digest("hex");
    };
    const h1 = await hash(3);
    await hash(10);
    assert.equal(await hash(3), h1, "seek is idempotent when going backwards");
    globalThis.at = at;
    for (const [name, fn] of sections) await fn(page, at, b);
    console.log("video-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
