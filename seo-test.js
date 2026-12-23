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
  assert.match(llms.text, /^# Unsolved\n\n> /);
  assert.match(llms.text, /https:\/\/unsolved\.live\/how-it-works/);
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
  const q = await get("/questions");
  assert.equal(q.status, 200, "questions page exists");
  const faq = schemas(q.text).find((s) => s["@type"] === "FAQPage");
  assert(faq.mainEntity.length >= 20, "enough questions");
  assert.equal(
    new Set(faq.mainEntity.map((x) => x.name)).size,
    faq.mainEntity.length,
    "no repeated question",
  );
  for (const x of faq.mainEntity)
    assert(q.text.includes(">" + x.name + "</h3>"), "visible: " + x.name);
  for (const x of faq.mainEntity)
    assert(
      llms.text.includes("### " + x.name + "\n\n" + x.acceptedAnswer.text),
      "in llms.txt: " + x.name,
    );
  for (const [where, text] of [
    ["sitemap", sitemap],
    ["llms.txt", llms.text],
    ["footer", (await get("/about")).text],
  ])
    assert(text.includes("/questions"), "linked from " + where);
  console.log("seo-test passed");
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
