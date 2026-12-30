// SolvedBox and Dodo Payments, against stand-ins for Supabase and Dodo Payments. No real payment service is called.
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
  payments = {},
  subs = {},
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
  if (/^sb_secret_/.test(req.headers.apikey) && req.headers.apikey !== secret) return send({ message: "Invalid API key" }, 401);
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
    rows.push({ ...rest, id: randomUUID(), owner: me, free: gift, home: gift || a.home, status: gift ? "review" : "unpaid", sessions: [], payments: [], refunds: [], subscription: null, renews: false, next_payment: null, live_until: null, created_at: new Date().toISOString() });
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
    if (a.approve) row.live_until = new Date(Date.now() + 366 * 864e5).toISOString();
    return send();
  }
  if (["product_checkout", "product_paid", "product_renews", "product_refunded"].includes(name)) {
    if (!server) return send({}, 403);
    if (name === "product_checkout") return row.sessions.push(a.session), send();
    if (name === "product_refunded") {
      const r = rows.find((x) => x.payments.includes(a.payment));
      if (r) r.refunds.push(a.payment), (r.renews = false);
      if (r?.payments.every((p) => r.refunds.includes(p))) r.status = "refunded";
      return send();
    }
    if (name === "product_renews") {
      const r = rows.find((x) => x.subscription === a.sub);
      if (r) Object.assign(r, { renews: a.renewing, next_payment: a.day });
      return send();
    }
    const r = rows.find((x) => a.sub && x.subscription === a.sub) || (row?.sessions.includes(a.session) ? row : null);
    if (!r) return send(null);
    if (r.payments.includes(a.payment)) return send(r.status);
    if (r.status === "unpaid") {
      Object.assign(r, { status: "review", subscription: a.sub });
      r.payments.push(a.payment);
    } else if (r.subscription !== a.sub) return send("extra");
    else {
      r.payments.push(a.payment);
      r.live_until = new Date(Date.parse(r.live_until) + 365 * 864e5).toISOString();
    }
    return send(r.status);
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
        .filter((r) => {
          const s = url.searchParams.get("subscription");
          return !s || (s === "not.is.null" ? r.subscription : r.subscription === s.slice(3));
        })
        .filter((r) => !url.searchParams.has("payments") || r.payments.includes(url.searchParams.get("payments").slice(5, -2)))
        .map((r) => (server ? r : { ...r, sessions: undefined, payments: undefined, subscription: undefined, renews: undefined, next_payment: undefined })),
    );
  send([]);
};
const dodo = async (req, res) => {
  const a = await body(req);
  if (dodoDown || req.headers.authorization !== "Bearer test-key") return (res.statusCode = 401), res.end("{}");
  const [, kind, key] = req.url.split("/");
  if (kind === "subscriptions") {
    const s = subs[key];
    if (!s) return (res.statusCode = 404), res.end("{}");
    if (req.method === "PATCH") {
      if (s.status === "cancelled") return (res.statusCode = 409), res.end("{}");
      Object.assign(s, a);
    }
    return res.end(JSON.stringify(s));
  }
  if (kind === "payments") return res.end(JSON.stringify(payments[key]));
  if (kind === "customers") return res.end(JSON.stringify({ link: `http://127.0.0.1:${payPage}/pay/card-of-${key}` }));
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
// A yearly subscription starts, and its first payment goes through.
const subscribe = (n, session, id) => {
  subs["sub_" + n] = { subscription_id: "sub_" + n, status: "active", cancel_at_next_billing_date: false, next_billing_date: "2027-12-30T10:00:00Z", customer: { customer_id: "cus_" + n } };
  payments["pay_" + n] = { payment_id: "pay_" + n, subscription_id: "sub_" + n, checkout_session_id: session, metadata: { listing_id: id }, is_update_payment_method: false };
  Object.assign(checkouts[session], { payment_status: "succeeded", payment_id: "pay_" + n });
  return payments["pay_" + n];
};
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

  // A wrong key is explained to the admin only.
  await start({ ...keys, SUPABASE_SECRET_KEY: "sb_secret_wrong" });
  assert.match((await call("admin", { op: "products" })).error, /SUPABASE_SECRET_KEY in Vercel is not right/);
  assert.equal((await call("maker", { op: "products" })).mode, "off");
  {
    const b = await launch(),
      c = await b.newContext();
    await c.addCookies([{ name: "unsolved_access", value: "admin", url: base }]);
    const p = await c.newPage();
    await p.goto(base + "/solvedbox");
    await p.locator("#sb-body").getByText("Copy the secret key from Supabase again").waitFor({ timeout: 6000 });
    await b.close();
  }
  await start({ ...keys, SUPABASE_SECRET_KEY: "sb_secret_ab\u2022\u2022\u2022\u2022" });
  assert.match((await call("admin", { op: "products" })).error, /SUPABASE_SECRET_KEY in Vercel is not right/);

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
  assert.equal(checkouts[session].mandate_min_amount_inr_paise, 500000);
  const paid = subscribe(1, session, first.id);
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
  assert.deepEqual([first.subscription, first.renews, first.next_payment], ["sub_1", true, "2027-12-30T10:00:00Z"]);
  // Paid twice by mistake: the second subscription ends at once and the first one stays.
  first.sessions.push("cks_twice");
  checkouts.cks_twice = {};
  assert.equal(await event("payment.succeeded", subscribe("twice", "cks_twice", first.id)), 200);
  assert.equal(subs.sub_twice.status, "cancelled");
  assert.deepEqual([subs.sub_1.status, first.status, first.payments.length], ["active", "review", 1]);
  // Another product sold from the same Dodo Payments account is left alone.
  subs.sub_other = { status: "active" };
  for (const type of ["payment.succeeded", "subscription.renewed", "refund.succeeded"])
    assert.equal(await event(type, { payment_id: "pay_other", subscription_id: "sub_other", metadata: {} }), 200);
  assert.deepEqual([subs.sub_other.status, rows.length], ["active", 2]);
  assert.equal(await event("refund.succeeded", { payment_id: "pay_1", is_partial: true }), 200);
  assert.equal(first.status, "review");
  assert.equal(await event("refund.succeeded", { payment_id: "pay_1", is_partial: false }), 200);
  assert.equal(first.status, "refunded");
  assert.equal(subs.sub_1.status, "cancelled", "a refunded listing is never charged again");
  assert.equal(await event("refund.succeeded", { payment_id: "pay_1", is_partial: false }), 200);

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
    const second = subscribe(2, photos.sessions[0], photos.id);
    await maker.goto(base + "/solvedbox?listing=" + photos.id);
    await maker.getByText("Payment received.").waitFor();
    await maker.getByText("We are reviewing it").waitFor();
    assert.equal(new URL(maker.url()).search, "");
    await admin.reload();
    await button(admin, "Approve").click();
    await admin.waitForFunction(() => document.querySelectorAll(".vote").length === 2);
    // The owner cancels auto-renewal, and turns it on again.
    await maker.reload();
    await maker.getByText("Live. Renews on 30 Dec 2027").waitFor();
    assert.equal(await button(maker, "Cancel auto-renewal").count(), 1, "the free listing has nothing to cancel");
    await button(maker, "Cancel auto-renewal").click();
    await maker.locator("dialog").getByText("You will not be charged again.").waitFor();
    await maker.locator("dialog button.primary").click();
    await maker.getByText("Auto-renewal is cancelled").waitFor();
    assert.deepEqual([subs.sub_2.cancel_at_next_billing_date, subs.sub_2.status, photos.status], [true, "active", "live"]);
    // The message shows first, then the cards are drawn again.
    await maker.getByText("Live until").nth(1).waitFor();
    await button(maker, "Turn on auto-renewal").click();
    await maker.locator("dialog").getByText("The next payment is on 30 Dec 2027").waitFor();
    await maker.locator("dialog button.primary").click();
    await maker.getByText("Live. Renews on 30 Dec 2027").waitFor();
    assert.equal(subs.sub_2.cancel_at_next_billing_date, false);
    // Nobody else can touch it, or see that it renews.
    for (const op of ["renewProduct", "cardProduct", "payProduct"]) assert((await call("voter", { op, id: photos.id, on: false })).error, op);
    assert.equal(subs.sub_2.cancel_at_next_billing_date, false);
    assert((await call("voter", { op: "products" })).items.every((p) => !("renews" in p) && !("until" in p)));
    // Cancelled on Dodo Payments' own page instead: the site follows.
    subs.sub_2.cancel_at_next_billing_date = true;
    assert.equal(await event("subscription.updated", { subscription_id: "sub_2" }), 200);
    assert.equal(photos.renews, false);
    subs.sub_2.cancel_at_next_billing_date = false;
    // A year later it renews once, however often the message comes.
    const until = Date.parse(photos.live_until);
    subs.sub_2.next_billing_date = "2028-12-30T10:00:00Z";
    for (let i = 0; i < 2; i++) assert.equal(await event("payment.succeeded", { ...second, payment_id: "pay_2b", checkout_session_id: null, metadata: {} }), 200);
    assert.equal((Date.parse(photos.live_until) - until) / 864e5, 365);
    assert.deepEqual([photos.renews, photos.next_payment], [true, "2028-12-30T10:00:00Z"]);
    // A renewal that failed leads to the page for changing the card.
    const kept = photos.live_until;
    photos.live_until = new Date(Date.now() - 1000).toISOString();
    await maker.reload();
    await maker.getByText("Renewal payment failed").waitFor();
    await button(maker, "Update payment").click();
    await maker.waitForURL("**/pay/card-of-cus_2");
    photos.live_until = kept;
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
    dodoDown = true;
    assert((await call("admin", { op: "reviewProduct", id: photos.id, approve: false })).error);
    assert.equal(photos.status, "live", "it stays while its subscription cannot be cancelled");
    dodoDown = false;
    await admin.locator(`.sb[data-id="${photos.id}"]`).getByRole("button", { name: "Take down" }).click();
    await admin.locator("dialog button.primary").click();
    await admin.waitForFunction(() => document.querySelectorAll(".vote").length === 1);
    assert.deepEqual([photos.status, subs.sub_2.status, photos.renews], ["declined", "cancelled", false]);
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
