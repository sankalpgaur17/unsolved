// What search engines and AI assistants read: llms.txt, robots.txt, sitemap and structured data.
const assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
const get = async (path) => {
  const r = await fetch(base + path);
  return {
    status: r.status,
    type: r.headers.get("content-type"),
    text: await r.text(),
  };
};
const schemas = (html) =>
  [
    ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
  ].map((m) => JSON.parse(m[1]));
(async () => {
  const llms = await get("/llms.txt");
  assert.equal(llms.status, 200, "llms.txt exists");
  assert.match(llms.type, /^text\/plain/);
  // Links to the old address lead to the same page on the new one.
  for (const [host, path, to] of [
    ["unsolved.live", "/", "https://onsolved.com/"],
    ["www.unsolved.live", "/problems/abc?x=1", "https://onsolved.com/problems/abc?x=1"],
    ["unsolved.live", "/api", null],
    ["onsolved.com", "/about", null],
  ]) {
    const r = await new Promise((done) =>
      require("node:http").get(base + path, { headers: { host } }, (x) => {
        x.resume();
        done(x);
      }),
    );
    assert.equal(r.headers.location ?? null, to, host + path);
    if (to) assert.equal(r.statusCode, 308);
  }
  assert.match(llms.text, /^# onsolved\n\n> /);
  assert.match(llms.text, /https:\/\/onsolved\.com\/how-it-works/);
  assert.match(llms.text, /\/problems\//, "lists problems");
  assert.doesNotMatch(llms.text, /Alex Morgan|Maya Chen/, "no member names");
  assert.equal((await get("/llm.txt")).text, llms.text, "llm.txt works too");

  const robots = (await get("/robots.txt")).text;
  for (const bot of [
    "GPTBot",
    "OAI-SearchBot",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
  ])
    assert(robots.includes("User-Agent: " + bot), "robots.txt names " + bot);
  // a bot with its own group ignores the general one, so the private paths are repeated
  assert.equal(robots.match(/Disallow: \/api/g).length, 2);

  const sitemap = (await get("/sitemap.xml")).text;
  assert.match(
    sitemap,
    /\/problems\/[^<]+<\/loc>\s*<lastmod>/,
    "problem dates",
  );

  const home = schemas((await get("/")).text);
  const org = home.find((s) => s["@type"] === "Organization");
  assert.equal(org?.founder.name, "Sankalp Gaur");

  const id = llms.text.match(/\/problems\/([\w-]+)/)[1];
  const page = schemas((await get("/problems/" + id)).text);
  const post = page.find((s) => s["@type"] === "DiscussionForumPosting");
  assert(post.author?.name, "every problem names an author");
  assert.equal(post.comment.length, post.commentCount, "comments described");
  assert(page.find((s) => s["@type"] === "BreadcrumbList"));
  // Common searches are answered in llms.txt, with their other wordings.
  assert(llms.text.match(/^### /gm).length >= 20, "enough questions");
  for (const phrase of [
    "mini projects",
    "final year project",
    "Hackathon problem statements",
    "startup",
    "List your SaaS",
    "Market your SaaS",
    "Find problems",
    "Build something",
    "Mini project",
    "/list-your-product",
  ])
    assert(llms.text.includes(phrase), "answers: " + phrase);
  assert.equal((await get("/questions")).status, 404, "no questions page");
  assert(!sitemap.includes("/questions"));
  assert.match(
    (await get("/")).text,
    /<title>[^<]*problem statements[^<]*<\/title>/i,
  );
  // The About page answers one question for each audience.
  const about = schemas((await get("/about")).text).find(
    (s) => s["@type"] === "FAQPage",
  );
  for (const who of ["students", "innovators", "post a problem", "list my SaaS"])
    assert(
      about.mainEntity.some((x) => x.name.includes(who)),
      "About answers: " + who,
    );
  // Legal pages load and are linked from the footer.
  for (const path of ["/privacy", "/terms"]) {
    const legal = await get(path);
    assert.equal(legal.status, 200, path);
    assert(legal.text.includes("sankalpgaur@onsolved.com"), path);
    assert((await get("/")).text.includes(`href="${path}"`), "footer " + path);
    assert(sitemap.includes(path), "sitemap " + path);
  }
  // Product scroller: ten open slots (shown twice for the loop) and a page explaining how to apply.
  const scroller = (await get("/")).text;
  assert.equal(scroller.match(/class="slot empty"/g).length, 20, "ten slots");
  assert(/first 5 listings are free/i.test(scroller));
  const apply = await get("/list-your-product");
  assert.equal(apply.status, 200);
  assert(apply.text.includes("mailto:sankalpgaur@onsolved.com?subject="));
  assert.match(apply.text, /<title>List your SaaS or product/);
  assert(sitemap.includes("/list-your-product"));
  console.log("seo-test passed");
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
