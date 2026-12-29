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
      const ring = document.querySelector("#l-ring"), dot = document.querySelector("#l-dot");
      const L = ring.getTotalLength();
      const off = parseFloat(getComputedStyle(ring).strokeDashoffset);
      const d = dot.getBoundingClientRect(), m = document.querySelector("#l-mark").getBoundingClientRect();
      const w = document.querySelector("#l-word").getBoundingClientRect();
      return { frac: off / L, fill: getComputedStyle(dot).fill, dx: d.x + d.width / 2, dy: d.y + d.height / 2,
        m: [m.x, m.y, m.right, m.bottom], w: [w.x, w.y, w.right, w.bottom],
        wop: parseFloat(getComputedStyle(document.querySelector("#l-word")).opacity) };
    });
  const word = (id) => page.evaluate((id) => document.querySelector(id).textContent, id);
  await at(10.3);
  assert.equal(await word("#l-word"), "onsolved");
  let i = await info();
  assert(i.frac > 0.9, "ring barely drawn at 10.3: " + i.frac);
  await at(11.8);
  i = await info();
  assert(i.frac > 0.05 && i.frac < 0.95, "mid-morph ring: " + i.frac);
  assert.equal(i.fill, "rgb(200, 116, 26)", "the ? dot is the amber logo dot throughout");
  await at(13.9);
  assert.equal(await word("#l-word"), "onsolved", "the name under the logo");
  i = await info();
  assert(Math.abs(i.frac) < 0.01, "ring complete: " + i.frac);
  assert.equal(i.fill, "rgb(200, 116, 26)");
  const mk = await page.evaluate(() => { const r = document.querySelector("#l-mark").getBoundingClientRect(); return [r.x, r.y, r.width]; });
  const ex = mk[0] + (31.5 / 40) * mk[2], ey = mk[1] + (8.5 / 40) * mk[2];
  assert(Math.abs(i.dx - ex) < 2 && Math.abs(i.dy - ey) < 2, `dot at ${i.dx},${i.dy} want ${ex},${ey}`);
  assert(i.wop > 0.95, "wordmark visible");
  assert(i.w[1] >= i.m[3] - 1 || i.w[3] <= i.m[1] + 1, "wordmark does not overlap the mark");
});
test("scenes 4-5 site and features", async (page, at) => {
  const box = (sel) =>
    page.evaluate((sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect(), o = parseFloat(getComputedStyle(e).opacity);
      return { x: r.x, y: r.y, r: r.right, b: r.bottom, o };
    }, sel);
  const inStage = (r, what) =>
    assert(r && r.x >= 0 && r.y >= 0 && r.r <= 1080 && r.b <= 1080, what + " inside stage: " + JSON.stringify(r));
  assert(flat(await at(16.5)).includes("Post and find problems."));
  const h = await box("#st-head");
  assert(h.o > 0.95, "headline opaque");
  inStage(h, "headline");
  const v = flat(await at(19.5));
  for (const line of ["For students: find problems for projects", "For innovators: find problems worth building", "Have a problem? post it, meet people who solve it"])
    assert(v.includes(line), "audience line: " + line);
  const cs = [await box("#aud-0"), await box("#aud-1"), await box("#aud-2")];
  cs.forEach((c, i) => { assert(c.o > 0.95); inStage(c, "chip " + i); });
  for (let i = 0; i < 2; i++) assert(cs[i].b <= cs[i + 1].y, "chips do not overlap");
  assert(flat(await at(22.5)).includes("Post a problem"));
  assert(flat(await at(22.5)).includes("Duplicate photos keep filling up my phone storage"), "title fully typed");
  await at(25.8);
  assert.equal(await page.evaluate(() => document.querySelector("#pc-count").textContent), "248");
  await at(24.5);
  const mid = +(await page.evaluate(() => document.querySelector("#pc-count").textContent));
  assert(mid > 3 && mid < 248, "mid-count " + mid);
  // the post box takes a title, a description and #tags, and turns into a post without old-style pills
  assert(flat(await at(22.0)).includes("#photos"), "tags are typed in the description");
  const posted = flat(await at(25.8));
  for (const n of ["Anonymous", "unsolved", "#Technology", "#photos", "I face this"]) assert(posted.includes(n), "post: " + n + " in " + posted);
  const r = flat(await at(28.8));
  for (const n of ["Maya", "Arjun", "Lena", "Add to the discussion"]) assert(r.includes(n), n + " in the discussion");
  assert(await page.evaluate(() => { const c = document.querySelector("#pc").getBoundingClientRect(); return [...document.querySelectorAll("#pc .cmt, #pc-box")].every((e) => { const r = e.getBoundingClientRect(); return r.x >= c.x && r.right <= c.right && r.bottom <= c.bottom; }); }), "the discussion is inside the post");
  const g = flat(await at(31.8));
  for (const n of ["Healthcare", "Education", "Environment", "Technology", "Transport", "Fintech"]) assert(g.includes(n), n + " category");
  assert.equal(await page.evaluate(() => document.querySelector("#search-text").textContent), "technology");
  const bd = flat(await at(35.5));
  assert(bd.includes("PROBLEMS") && bd.includes("First Step"), "badge: " + bd);
  assert.equal(await page.evaluate(() => document.querySelector("#vb-num").textContent), "1");
  inStage(await box("#vb-art"), "badge");
  // captions never overlap the content above them at their hold times
  for (const t of [22.5, 25.8, 28.8, 31.8, 35.5]) {
    await at(t);
    const cap = await box("#cap"), vis2 = await page.evaluate(() => {
      const r = document.querySelector("#feat-body").getBoundingClientRect(); return r.bottom; });
    assert(cap && cap.y >= vis2 - 1, `caption clear of content at ${t}: ${cap.y} vs ${vis2}`);
  }
});
test("scene 6 close and end", async (page, at) => {
  await at(38.4 + 22.4);
  const av = await page.evaluate(() =>
    [...document.querySelectorAll("[id^=av-]")].filter((e) => {
      const r = e.getBoundingClientRect(), o = parseFloat(getComputedStyle(e).opacity);
      return o > 0.5 && r.x >= 0 && r.y >= 0 && r.right <= 1080 && r.bottom <= 1080;
    }).length);
  assert(av >= 6, "avatars inside stage: " + av);
  assert(flat(await at(38.6 + 22.4)).includes("A community that solves problems."));
  const hb = await page.evaluate(() => { const r = document.querySelector("#cl-head").getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom]; });
  assert(hb[0] >= 0 && hb[2] <= 1080 && hb[3] <= 1080, "headline inside stage " + hb);
  const none = async () => page.evaluate(() => [...document.querySelectorAll("[id^=av-]")].every((e) => parseFloat(getComputedStyle(e).opacity) * parseFloat(getComputedStyle(e.parentElement).opacity) < 0.3 || getComputedStyle(e.closest(".scene")).display === "none"));
  const end = flat(await at(71));
  assert.equal(await page.evaluate(() => document.querySelector("#e-word").textContent), "onsolved");
  assert(!end.includes("community"), "end card: " + end);
  assert(await none(), "no avatars on the end card");
  const ring = await page.evaluate(() => { const e = document.querySelector("#e-ring"); return parseFloat(getComputedStyle(e).strokeDashoffset) / e.getTotalLength(); });
  assert(Math.abs(ring) < 0.01, "end logo ring complete");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("#e-dot")).fill), "rgb(200, 116, 26)");
  assert.deepEqual(await page.evaluate(() => ["#e-h0", "#e-h1"].map((q) => document.querySelector(q).textContent + getComputedStyle(document.querySelector(q)).opacity)), ["Post your unsolved onsolved.1", "Find a solved onsolved.1"], "the hook");
  assert(end.includes("Join onsolved"), "end card carries the join call: " + end);
  const pill = await page.evaluate(() => { const r = document.querySelector("#e-join").getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom]; });
  assert(pill[0] >= 0 && pill[2] <= 1080 && pill[3] <= 1080, "join pill inside the stage " + pill);
  const mark = await page.evaluate(() => { const r = document.querySelector("#e-mark").getBoundingClientRect(); const w = document.querySelector("#e-word").getBoundingClientRect(); return [r.bottom, w.y, w.bottom]; });
  assert(pill[1] >= mark[2] - 1, "join pill sits below the wordmark " + pill + " " + mark);
  await at(66.2);
  assert.equal(await page.evaluate(() => document.querySelector("#e-word").textContent), "onsolved", "onsolved ? still on screen before the morph ends");
  const h1 = async (t) => { await at(t); return page.evaluate(() => document.querySelector("#stage").innerHTML); };
  assert.equal(await h1(72), await h1(71.99), "last frame is static");
});
test("sound", async (page) => {
  const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
  const out = path.join(os.tmpdir(), "unsolved-music-test.wav");
  cp.execFileSync("python3", [path.join(__dirname, "video/music.py"), out]);
  const buf = fs.readFileSync(out);
  assert.equal(buf.readUInt16LE(22), 2, "stereo");
  assert.equal(buf.readUInt32LE(24), 44100, "sample rate");
  assert.equal(buf.readUInt16LE(34), 16, "16-bit");
  const dataSize = buf.readUInt32LE(40), dur = dataSize / (44100 * 4);
  assert(Math.abs(dur - (300 * 60) / 170 - 4.5) < 0.01, "duration " + dur);
  const pcm = new Int16Array(buf.buffer.slice(buf.byteOffset + 44, buf.byteOffset + 44 + dataSize));
  let peak = 0;
  for (const v of pcm) peak = Math.max(peak, Math.abs(v));
  assert(peak / 32768 < 0.9 && peak / 32768 > 0.2, "peak " + peak / 32768);
  // without a song this is the touch-sound layer: the presses are heard where the film shows them
  const rms = (a, b) => { let e = 0, n = 0; for (let i = Math.round(a * 44100) * 2; i < Math.round(b * 44100) * 2; i++, n++) e += pcm[i] ** 2; return Math.sqrt(e / n); };
  for (const [film, what] of [[22.1, "anonymous toggle"], [23.9, "I face this too"], [26.2, "discussion opened"], [44.4, "dark"], [46.0, "discussion opened while browsing"], [48.0, "light"], [56.8, "member picked"], [80.45, "listing lands"]]) {
    const r = await page.evaluate((f) => realOf(f), film);
    assert(rms(r, r + 0.06) > 300, what + " has its press sound: " + rms(r, r + 0.06));
  }
  assert(rms(dur - 0.1, dur) < 50, "faded out at the end");
});
test("browsing with a quick theme tap, search and Just Shipped", async (page) => {
  const film = async (t) => { await page.evaluate((t) => seek(t), t); return flat(await page.evaluate(vis)); };
  const disc = () => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#fr-night")).clipPath.slice(7)));
  // dark mode is a passing tap while browsing: same headline before, during and after, and no words about it
  for (const t of [40.5, 43.9, 46.8, 49.4]) {
    const s = await film(t);
    assert(s.includes("A repository of problems."), "headline stays at " + t);
    assert(!/light|dark|theme|switch/i.test(s), "no words about the theme at " + t + ": " + s);
  }
  await film(43.9);
  assert.equal(await disc(), 0, "light before the press");
  await film(46.4);
  assert((await disc()) >= 1200, "the page is dark");
  assert.equal(await page.evaluate(() => document.querySelector("#night, #scene-night, #scene-theme")), null, "the stage itself stays light");
  // the discussion opens inside the post while browsing
  const grown = () => page.evaluate(() => document.querySelector("#fr-dfeed .fd-top").getBoundingClientRect().height);
  await film(45.9);
  const shut = await grown();
  await film(47.2);
  assert((await grown()) - shut > 380, "the discussion opened");
  assert((await film(47.2)).includes("Open any discussion"));
  await film(49.4);
  assert.equal(await disc(), 0, "light again");
  // the cursor sits on the real buttons of the capture (970 css px shown 1020 wide, in a window at 30,196)
  const tip = (t) => page.evaluate((t) => { seek(t); const r = document.querySelector("#rp-cur").getBoundingClientRect(); return [r.x + 7, r.y + 5]; }, t);
  const k = 1020 / 970;
  for (const t of [44.38, 47.98]) {
    const c = await tip(t);
    assert(Math.abs(c[0] - (30 + 645.4 * k)) < 6 && Math.abs(c[1] - (196 + 34 * k)) < 6, "cursor on the theme button " + c);
  }
  const talk = await tip(45.98), post = await page.evaluate(() => { const r = document.querySelector("#fr-dfeed").getBoundingClientRect(); return r.y; });
  assert(Math.abs(talk[0] - (30 + 92 * k)) < 8 && Math.abs(talk[1] - (post + 2122 * k)) < 8, "cursor on the discussion button " + talk);
  const one = await film(53.6);
  for (const n of ["photos", "People", "Campus Photos", "Problems", "Duplicate photos fill up phone storage"]) assert(one.includes(n), "search: " + n + " in " + one);
  const two = await film(56.6);
  for (const n of ["People", "Sankalp Gaur", "Problems", "Thousands of screenshots"]) assert(two.includes(n), "search: " + n);
  assert(!two.includes("Campus Photos"), "old results are gone");
  const sh = await film(83.5);
  for (const n of ["Just Shipped", "Solved for your onsolved", "onsolved", "Built something that solves a problem?"]) assert(sh.includes(n), "shipped: " + n);
  assert(!/free/i.test(sh), "the temporary offer is not in the film");
  const un = await page.evaluate(() => { const r = document.querySelector("#sh-un").getBoundingClientRect(); return [r.x + r.width / 2, r.bottom]; });
  assert(Math.abs(un[0] - 540) < 1.5, "the listing stops in the middle " + un);
  assert(un[1] < (await page.evaluate(() => document.querySelector("#sh-l1").getBoundingClientRect().y)), "clear of the line below");
});
test("the opening moves on sooner, and the name is always lowercase", async (page) => {
  const s = await page.evaluate(() => realOf(10) - realOf(4));
  assert(s > 5 && s < 5.5, "the scattered part lasts " + s);
  assert.equal(await page.evaluate(() => /Unsolved|Onsolved/.test(document.querySelector("#stage").textContent)), false);
});
test("every cut lands on a beat of the song", async (page) => {
  const beats = await page.evaluate(() => [15, 36.4, 44.4, 63.8, 90.9].map((f) => (realOf(f) * 170) / 60));
  assert.deepEqual(beats.map((b) => +b.toFixed(6)), [44, 112, 140, 204, 300]);
});
test("scenes 5b-5d repository, profile, connect", async (page, at) => {
  const inside = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].every((e) => { const r = e.getBoundingClientRect(); return r.x >= 0 && r.y >= 0 && r.right <= 1080 && r.bottom <= 1080; }), sel);
  // repository of problems
  const r = flat(await at(40.5));
  assert(r.includes("A repository of problems."), "repo headline");
  assert(r.includes("Browse every problem"));
  const shot = await page.evaluate(() => { const i = document.querySelector("#fr-feed img"), r = document.querySelector("#fr-win").getBoundingClientRect(); return [i.complete && i.naturalWidth >= 1940, r.x, r.y, r.right, r.bottom]; });
  assert(shot[0], "the real home-page capture is loaded");
  assert(shot[1] >= 0 && shot[3] <= 1080 && shot[4] <= 1080, "repository window inside the stage " + shot);
  // profile
  const p = flat(await at(46.5));
  for (const n of ["Sankalp Gaur", "Following", "Problems", "Comments", "Faced", "See who is behind every problem"]) assert(p.includes(n), "profile: " + n);
  const nums = await page.evaluate(() => ["#pf-n0", "#pf-n1", "#pf-n2"].map((s) => document.querySelector(s).textContent));
  assert.deepEqual(nums, ["12", "48", "31"]);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll(".pf-bdg")].filter((e) => parseFloat(getComputedStyle(e).opacity) > 0.95).length), 4, "four badges shown");
  assert(await inside(".pf-bdg") && (await inside("#pf-card")), "profile inside the stage");
  // seeker meets solvers
  const c = flat(await at(53.8));
  for (const n of ["Sankalp Gaur", "Seeker", "Maya", "Arjun", "Lena", "Solver", "Connected", "Connect with solution givers"]) assert(c.includes(n), "connect: " + n);
  assert(await inside(".cn-row") && (await inside("#fcard")), "connect inside the stage");
  // closing legend
  assert(flat(await at(61.2)).includes("Hunters"), "closing legend names the three roles");
  // the closing card and the repository show problems from several sectors, not one
  const sectors = new Set();
  for (const t of [59.7, 60.6, 61.5, 62.1]) { await at(t); sectors.add(await page.evaluate(() => document.querySelector("#fc-tag").textContent)); }
  assert(sectors.size >= 3, "closing card cycles through sectors: " + [...sectors]);
});
test("payoff, steps and the closing call", async (page, at) => {
  const inside = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].every((e) => { const r = e.getBoundingClientRect(); return r.x >= 0 && r.y >= 0 && r.right <= 1080 && r.bottom <= 1080; }), sel);
  // hook: loose cards are already on screen in the first second, behind the headline
  await at(0.8);
  const hooks = await page.evaluate(() => [...document.querySelectorAll("[id^=hk-]")].filter((e) => parseFloat(getComputedStyle(e).opacity) > 0.3).length);
  assert(hooks >= 5, "hook cards on screen at 0.8s: " + hooks);
  // anonymous option gets its own line
  assert(flat(await at(22.7)).includes("Your name stays hidden"), "anonymous subtext");
  // how it works + the payoff
  const sv = flat(await at(57.9));
  for (const n of ["How it works", "Post", "Discuss", "Build", "Solved"]) assert(sv.includes(n), "steps: " + n + " in " + sv);
  assert.equal(await page.evaluate(() => document.querySelector("#sv-status").textContent), "solved");
  assert(await inside(".sv-node") && (await inside("#fcard")), "steps and card inside the stage");
  await at(55.9);
  assert.equal(await page.evaluate(() => document.querySelector("#sv-status").textContent), "unsolved", "problem is unsolved before the payoff");
  // the invitation, then the question, then the logo and the join call
  const cta = flat(await at(64.2));
  for (const n of ["Post it.", "Find one.", "Join the community."]) assert(cta.includes(n), "cta line: " + n);
  assert(await inside(".cta-line"), "cta inside the stage");
  const ask = flat(await at(66.0));
  assert(ask.includes("What's your"), "the question: " + ask);
  // captions share one style
  const caps = await page.evaluate(() => ["#cap-0", "#rp-cap", "#pf-cap", "#cn-cap"].map((s) => getComputedStyle(document.querySelector(s)).textTransform + getComputedStyle(document.querySelector(s)).letterSpacing));
  assert.equal(new Set(caps).size, 1, "all captions share one style: " + caps);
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
      await page.evaluate((t) => seek(T(t)), t); // the scene checks below use story times
      return page.evaluate(vis);
    };
    // Task 1: engine.
    assert.equal(await page.evaluate(() => DURATION), 94.8);
    assert(Math.abs((await page.evaluate(() => LENGTH)) - 110.382) < 1e-3);
    await page.evaluate(() => seekReal((136 * 60) / 170));
    const slow = await page.evaluate(() => document.querySelector("#stage").innerHTML);
    await page.evaluate(() => seek(filmOf((136 * 60) / 170)));
    assert.equal(slow, await page.evaluate(() => document.querySelector("#stage").innerHTML), "seekReal(t) is seek(filmOf(t))");
    assert(await page.evaluate(() => [3, 21, 42, 50.4, 70, 94].every((f) => Math.abs(filmOf(realOf(f)) - f) < 1e-9)), "the clock runs both ways");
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
