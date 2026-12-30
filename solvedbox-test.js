// Solvedbox and Dodo Payments, against stand-ins for Supabase and Dodo Payments. No real payment service is called.
// solvedbox.sql holds the real database rules; the stand-in below follows them.
const { launch } = require("./test-browser"),
  http = require("node:http"),
  { spawn } = require("node:child_process"),
  { createHmac, randomUUID } = require("node:crypto"),
  assert = require("node:assert/strict");
const people = { maker: 1, voter: 2, admin: 9 },
  uid = (n) => "00000000-0000-4000-8000-00000000000" + n,
  secret = "sb_secret_test",
  hook = Buffer.from("a webhook key for this test only").toString("base64");
let rows = [],
  votes = [],
  checkouts = {},
  dodoDown = false,
  free = 5;
const body = async (req) => {
  let raw = "";
  for await (const c of req) raw += c;
  return raw ? JSON.parse(raw) : {};
};
const listen = (f) =>
  new Promise((ok) => {
    const s = http.createServer(f).listen(0, "127.0.0.1", () => ok(s));
  });
const supabase = async (req, res) => {
  const a = await body(req),
    url = new URL(req.url, "http://x"),
    name = url.pathname.split("/").pop(),
    token = (req.headers.authorization || "").replace("Bearer ", ""),
    me = people[token] && uid(people[token]),
    server = !req.headers.authorization && req.headers.apikey === secret,
    is = (k) => url.searchParams.get(k)?.replace(/^\w+\./, "");
  const send = (x, code = 200) => {
    res.statusCode = code;
    res.end(x === undefined ? "" : JSON.stringify(x));
  };
  const no = (message) => send({ code: "P0001", message }, 400);
  if (name === "user")
    return me ? send({ id: me, email: token + "@example.org", email_confirmed_at: "2026-01-01" }) : send({}, 401);
  if (name === "is_admin") return send(token === "admin");
  if (name === "categories") return send([{ id: randomUUID(), name: "Technology" }]);
  if (name === "profiles")
    return send(
      Object.entries(people)
        .map(([n, i]) => ({ id: uid(i), display_name: n[0].toUpperCase() + n.slice(1), username: n, bio: "" }))
        .filter((p) => !is("id") || p.id === is("id")),
    );
  const row = rows.find((r) => r.id === a.pid);
  if (name === "submit_product") {
    const gift = a.allow_free && free > 0 && !rows.some((r) => r.owner === me && r.free);
    if (gift) free--;
    const { allow_free, ...rest } = a;
    rows.push({ ...rest, id: randomUUID(), owner: me, free: gift, home: gift || a.home, status: gift ? "review" : "unpaid", sessions: [], payments: [], created_at: new Date().toISOString() });
    return send({ id: rows.at(-1).id, free: gift });
  }
  if (name === "vote_product") {
    if (!row || row.owner === me || row.status !== "live") return no("not available");
    votes = votes.filter((v) => v.product_id !== a.pid || v.user_id !== me);
    if (a.vote) votes.push({ product_id: a.pid, user_id: me, value: a.vote });
    return send();
  }
  if (name === "review_product") {
    if (token !== "admin") return no("forbidden");
    row.status = a.approve ? "live" : "declined";
    return send();
  }
  if (["product_checkout", "product_paid", "product_refunded"].includes(name)) {
    if (!server) return send({}, 403);
    if (name === "product_checkout") return row.sessions.push(a.session), send();
    if (name === "product_refunded") {
      const r = rows.find((x) => x.payments.includes(a.payment));
      if (r) r.status = "refunded";
      return send();
    }
    if (!row?.sessions.includes(a.session)) return send(null);
    if (!row.payments.includes(a.payment)) row.payments.push(a.payment);
    if (row.status === "unpaid") row.status = "review";
    return send(row.status);
  }
  if (name === "product_scores")
    return send(rows.map((r) => ({ product_id: r.id, score: votes.filter((v) => v.product_id === r.id).reduce((n, v) => n + v.value, 0) })));
  if (name === "free_listings_left") return send(free);
  if (name === "product_votes") return send(votes.filter((v) => v.user_id === me));
  if (name === "products")
    return send(
      rows
        .filter((r) => server || token === "admin" || r.owner === me || r.status === "live")
        .filter((r) => (is("id") ? r.id === is("id") : true) && (is("owner") ? r.owner === is("owner") : true))
        .filter((r) => {
          const s = url.searchParams.get("status");
          return !s || (s.startsWith("neq.") ? r.status !== s.slice(4) : r.status === s.slice(3));
        })
        .filter((r) => !url.searchParams.has("home") || r.home)
        .map((r) => (server ? r : { ...r, sessions: undefined, payments: undefined })),
    );
  send([]);
};
const dodo = async (req, res) => {
  const a = await body(req);
  if (dodoDown || req.headers.authorization !== "Bearer test-key") return (res.statusCode = 401), res.end("{}");
  if (req.method === "POST") {
    const session_id = "cks_" + randomUUID();
    checkouts[session_id] = { ...a, payment_status: null };
    return res.end(JSON.stringify({ session_id, checkout_url: `http://127.0.0.1:${payPage}/pay/${session_id}` }));
  }
  const id = req.url.split("/").pop();
  if (req.url.startsWith("/pay/")) return res.setHeader("Content-Type", "text/html"), res.end("<h1>Payment page</h1>");
  res.end(JSON.stringify({ id, ...checkouts[id] }));
};
let payPage;
const event = (type, data, { key = hook, age = 0 } = {}) => {
  const raw = JSON.stringify({ type, data }),
    id = "msg_1",
    time = String(Math.floor(Date.now() / 1000) - age);
  return fetch(base + "/api/dodo", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": time,
      "webhook-signature": "v1,bad v1," + createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${time}.${raw}`).digest("base64"),
    },
    body: raw,
  }).then((r) => r.status);
};
const PORT = 3027,
  base = "http://127.0.0.1:" + PORT,
  logo = "data:image/jpeg;base64,AAAA";
const call = (who, a) =>
  fetch(base + "/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(who ? { cookie: "unsolved_access=" + who } : {}) },
    body: JSON.stringify(a),
  }).then((r) => r.json());
let server;
async function start(env) {
  if (server) {
    const gone = new Promise((ok) => server.once("exit", ok));
    server.kill();
    await gone;
  }
  server = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT, DEMO_MODE: "0", SITE_URL: base, ...env } });
  for (let i = 0; i < 150; i++) {
    if (await fetch(base + "/robots.txt").catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw Error("Server did not start");
}
process.on("exit", () => server?.kill());
(async () => {
  const db = await listen(supabase),
    pay = await listen(dodo);
  payPage = pay.address().port;
  const keys = {
    SUPABASE_URL: "http://127.0.0.1:" + db.address().port,
    SUPABASE_SECRET_KEY: secret,
    DODO_PAYMENTS_API_KEY: "test-key",
    DODO_PAYMENTS_WEBHOOK_KEY: "whsec_" + hook,
    DODO_LISTING_PRODUCT: "pdt_listing",
    DODO_HOME_PRODUCT: "pdt_home",
    DODO_PAYMENTS_BASE_URL: "http://127.0.0.1:" + payPage,
  };
  const listing = { op: "listProduct", maker: "Maker", name: "Sample Sheets", url: "sheets.example", about: "Fixes messy rows in Excel files", tags: "Excel, #cleanup", logo };

  // Until every setting is filled in, nothing shows.
  await start({ ...keys, DODO_PAYMENTS_API_KEY: "" });
  assert.equal((await fetch(base + "/solvedbox")).status, 404);
  assert.equal((await call("admin", { op: "products" })).mode, "off");
  assert.equal(await event("payment.succeeded", {}), 404);
  assert.equal((await call("admin", {})).solvedbox, false);

  // Test mode: only the admin, and the payment page always opens.
  await start(keys);
  assert.equal((await call("maker", listing)).mode, "off");
  assert.equal(rows.length, 0, "a test card cannot buy a listing");
  assert.equal((await call("maker", {})).solvedbox, false);
  assert.equal((await call("admin", {})).solvedbox, true);
  assert((await call("admin", { ...listing, home: true })).pay);
  const [first] = rows,
    [session] = first.sessions;
  assert.deepEqual(checkouts[session].product_cart, [
    { product_id: "pdt_home", quantity: 1 },
  ]);
  assert((await call("admin", listing)).pay);
  assert.deepEqual(checkouts[rows[1].sessions[0]].product_cart, [{ product_id: "pdt_listing", quantity: 1 }]);
  assert.equal(checkouts[session].metadata.listing_id, first.id);
  assert.equal(first.url, "https://sheets.example/");
  assert.deepEqual(first.tags, ["excel", "cleanup"]);
  // Only a genuine, recent message about this very checkout marks it paid.
  const paid = { payment_id: "pay_1", checkout_session_id: session, metadata: { listing_id: first.id } };
  assert.equal(await event("payment.succeeded", paid, { key: Buffer.from("someone else").toString("base64") }), 401);
  assert.equal(await event("payment.succeeded", paid, { age: 900 }), 401);
  assert.equal((await fetch(base + "/api/dodo", { method: "POST", body: "{}" })).status, 401);
  assert.equal(await event("payment.failed", paid), 200);
  assert.equal(await event("payment.succeeded", { ...paid, checkout_session_id: "cks_other" }), 200);
  assert.equal(first.status, "unpaid");
  assert.equal(await event("payment.succeeded", paid), 200);
  assert.equal(await event("payment.succeeded", paid), 200);
  assert.equal(first.status, "review");
  assert.deepEqual(first.payments, ["pay_1"]);
  assert.equal(await event("refund.succeeded", { payment_id: "pay_1", is_partial: true }), 200);
  assert.equal(first.status, "review");
  assert.equal(await event("refund.succeeded", { payment_id: "pay_1", is_partial: false }), 200);
  assert.equal(first.status, "refunded");

  // Open to everyone.
  rows = [];
  await start({ ...keys, DODO_PAYMENTS_ENVIRONMENT: "live_mode" });
  for (const bad of [{ url: "javascript:alert(1)" }, { url: "http://a.example" }, { logo: "https://a.example/x.png" }, { name: "" }])
    assert((await call("maker", { ...listing, ...bad })).error, JSON.stringify(bad));
  assert((await call(null, listing)).error);
  assert.equal((await call("maker", listing)).free, true);
  assert.equal((await call("voter", { op: "reviewProduct", id: rows[0].id, approve: true })).error?.length > 0, true);
  assert.equal((await call(null, { op: "products" })).items.length, 0, "nothing shows before approval");

  const browser = await launch();
  try {
    const as = async (who, viewport = { width: 1268, height: 700 }) => {
      const c = await browser.newContext({ viewport });
      if (who) await c.addCookies([{ name: "unsolved_access", value: who, url: base }]);
      const p = await c.newPage();
      p.setDefaultTimeout(6000);
      p.on("pageerror", (e) => errors.push(e.message));
      return p;
    };
    const errors = [],
      button = (p, name) => p.getByRole("button", { name, exact: true });
    const admin = await as("admin");
    await admin.goto(base + "/solvedbox");
    await button(admin, "Approve").click();
    await admin.waitForSelector(".vote");
    // A second listing is paid for, home page included.
    const maker = await as("maker");
    await maker.goto(base + "/solvedbox");
    await maker.waitForSelector(".sb");
    assert.equal(await maker.locator(".vote button:disabled").count(), 2, "no vote for your own product");
    await button(maker, "Add listing").click();
    await maker.fill("[name=name]", "Sample <b>Photos</b>");
    await maker.fill("[name=url]", "https://photos.example/start");
    await maker.fill("[name=about]", "Finds near-identical photos on your phone");
    await maker.fill("[name=tags]", "photos, storage");
    await button(maker, "Pay $20").click();
    await maker.getByText("Choose a logo.").waitFor();
    await maker.setInputFiles("#sb-file", "public/11.jpg");
    await maker.waitForSelector("#sb-logo img");
    await maker.locator(".plan").scrollIntoViewIfNeeded();
    await maker.waitForSelector(".plan.play");
    await maker.waitForFunction(() => [...document.querySelectorAll(".cost b")].map((e) => e.textContent).join() === "$20,$40");
    assert.deepEqual(await maker.locator(".cost s").allInnerTexts(), ["$30", "$50"]);
    assert.deepEqual(await maker.locator(".off").allInnerTexts(), ["33% off", "20% off"]);
    assert.equal(await maker.locator("[name=place]").first().isChecked(), true, "the cheaper one is chosen first");
    assert(await maker.evaluate(() => [...document.querySelectorAll(".plan label")].every((e) => e.offsetHeight < 300 && e.scrollWidth <= e.clientWidth)), "the choices fit");
    await maker.locator(".plan label").nth(1).click();
    assert(await maker.isChecked("[value=home]"));
    dodoDown = true;
    await button(maker, "Pay $40").click();
    await maker.locator("#panel .error").getByText("Payment could not be opened").waitFor();
    dodoDown = false;
    await maker.reload();
    await button(maker, "Continue to payment").click();
    await maker.waitForURL("**/pay/*");
    // Leaving the payment page without paying changes nothing.
    const photos = rows[1];
    assert.equal(photos.home, true);
    assert.deepEqual(checkouts[photos.sessions[0]].product_cart, [{ product_id: "pdt_home", quantity: 1 }]);
    await maker.goto(base + "/solvedbox?listing=" + photos.id);
    await maker.getByText("Not paid yet. You can continue").waitFor();
    // Paid: known on return, even before the message from Dodo Payments.
    Object.assign(checkouts[photos.sessions[0]], { payment_status: "succeeded", payment_id: "pay_2" });
    await maker.goto(base + "/solvedbox?listing=" + photos.id);
    await maker.getByText("Payment received.").waitFor();
    await maker.getByText("We are reviewing it").waitFor();
    assert.equal(new URL(maker.url()).search, "");
    await admin.reload();
    await button(admin, "Approve").click();
    await admin.waitForFunction(() => document.querySelectorAll(".vote").length === 2);
    // Votes change the order; the search finds tools by problem.
    const voter = await as("voter", { width: 390, height: 844 });
    await voter.goto(base + "/solvedbox");
    await button(voter, "Upvote Sample Sheets").click();
    await voter.waitForFunction(() => document.querySelector('[data-id] [aria-pressed="true"]'));
    await button(voter, "Downvote Sample Sheets").click();
    await button(voter, "Downvote Sample Sheets").click();
    await button(voter, "Upvote Sample Sheets").click();
    await voter.waitForTimeout(300);
    assert.deepEqual(votes.map((v) => v.value), [1]);
    await voter.reload();
    await voter.waitForSelector(".vote");
    assert.equal(await voter.locator(".sb h2").first().innerText(), "Sample Sheets");
    assert.equal(await voter.locator(".vote b").first().innerText(), "1");
    assert.equal(await voter.locator(".sb h2 b").count(), 0, "names are shown as text");
    await voter.fill("#query", "too many photos on my phone");
    assert.equal(await voter.locator(".sb").count(), 1);
    assert.equal(await voter.locator(".sb a").getAttribute("href"), "https://photos.example/start");
    assert.equal(await voter.locator(".sb a").getAttribute("rel"), "sponsored noopener");
    assert(await voter.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await voter.click("#clearSearch");
    await voter.locator(".sb-tags button", { hasText: "#excel" }).click();
    assert.equal(await voter.locator(".sb").count(), 1);
    // The home page shows both, and the link in the menu.
    const home = await (await fetch(base + "/")).text();
    assert.match(home, /photos\.example\/start/);
    assert.match(await (await fetch(base + "/sitemap.xml")).text(), /\/solvedbox</);
    // Signed out: a vote asks to sign in.
    const guest = await as(null);
    await guest.goto(base + "/solvedbox");
    await button(guest, "Upvote Sample Sheets").click();
    await guest.waitForSelector("dialog.signin[open]");
    // Taken down.
    await button(admin, "Take down").first().click();
    await admin.locator("dialog button.primary").click();
    await admin.waitForFunction(() => document.querySelectorAll(".vote").length === 1);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log("solvedbox-test passed");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
