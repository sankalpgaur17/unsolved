// SolvedBox: reading, adding, paying for, voting on and reviewing listings. The rules live in solvedbox.sql.
const dodo = require("./dodo");
const prices = require("./plans");
const { url, apikey } = require("../auth").config;
const site = new URL(process.env.SITE_URL || "https://onsolved.com").origin;
const fail = (safe) => {
  throw Object.assign(new Error(safe), { safe });
};
const text = (s, n) =>
  String(s || "")
    .trim()
    .slice(0, n);
const uuid = (s) =>
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(String(s))
    ? String(s)
    : fail("Invalid item.");
const shown =
  "select=id,owner,maker,name,url,logo,about,tags,home,free,status,created_at";
async function ask(path, body, key = apikey, token) {
  const r = await fetch(url + "/rest/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  const raw = await r.text();
  if (!r.ok) {
    const issue = (() => {
      try {
        return JSON.parse(raw);
      } catch {
        return {};
      }
    })();
    console.warn("SolvedBox", path.split("?")[0], r.status, issue.code);
    throw Object.assign(Error("Database refused the request"), {
      reason: issue.message,
      code: issue.code,
    });
  }
  return raw ? JSON.parse(raw) : null;
}
// The server's own key, used only to record payments.
const own = (path, body) => {
  const key = process.env.SUPABASE_SECRET_KEY.trim();
  // Supabase takes its newer keys (sb_secret_…) in one header only; the older kind is needed in both.
  return ask(path, body, key, key.startsWith("sb_") ? null : key);
};
const paid = (id, session, payment) =>
  own("rpc/product_paid", { pid: id, session, payment });

async function open(id, home) {
  try {
    const { session_id, checkout_url } = await dodo.checkout(
      id,
      home,
      site + "/solvedbox",
    );
    if (!checkout_url) throw Error("No checkout link");
    await own("rpc/product_checkout", { pid: id, session: session_id });
    return { received: true, pay: checkout_url };
  } catch (e) {
    console.warn("Checkout", e.message);
    fail(
      "Payment could not be opened. Your listing is saved, so you can try again from this page.",
    );
  }
}
async function products(a, me, token) {
  if (dodo.mode === "off") return { received: true, mode: "off" };
  const db = (path, body) => ask(path, body, apikey, token);
  const admin = me ? (await db("rpc/is_admin", {})) === true : false;
  // Test cards must never buy a real listing, so in test mode only the admin gets in.
  if (dodo.mode === "test" && !admin) return { received: true, mode: "off" };
  if (a.op !== "products" && !me) fail("Please sign in again to continue.");
  const mine = async (id) =>
    (
      await db("products?" + shown + "&id=eq." + uuid(id) + "&owner=eq." + me)
    )[0] || fail("This listing is not yours.");
  switch (a.op) {
    case "listProduct": {
      let link;
      try {
        link = new URL(
          /^https?:\/\//i.test(a.url) ? a.url : "https://" + text(a.url, 300),
        );
      } catch {
        fail("Check the website link.");
      }
      if (
        link.protocol !== "https:" ||
        !link.hostname.includes(".") ||
        link.username ||
        link.href.length > 300
      )
        fail("The website link must start with https://");
      if (!text(a.maker, 80) || !text(a.name, 60) || !text(a.about, 160))
        fail("Enter your name, the product name and a brief description.");
      if (
        !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.logo) ||
        a.logo.length > 20000
      )
        fail("Choose a logo.");
      const tags = [
        ...new Set(
          text(a.tags, 200)
            .toLowerCase()
            .split(/[,#\s]+/)
            .map((t) => t.slice(0, 30))
            .filter(Boolean),
        ),
      ].slice(0, 5);
      let made;
      try {
        made = await db("rpc/submit_product", {
          maker: text(a.maker, 80),
          name: text(a.name, 60),
          url: link.href,
          logo: a.logo,
          about: text(a.about, 160),
          tags,
          home: a.home === true,
          // A test purchase has to reach the payment page, so free places wait for the real opening.
          allow_free: dodo.mode === "live",
        });
      } catch (e) {
        fail(
          e.reason === "too many"
            ? "You can add 5 listings a day. Please try again tomorrow."
            : "The listing could not be saved. Check the form and try again.",
        );
      }
      return made.free
        ? { received: true, free: true }
        : open(made.id, a.home === true);
    }
    case "payProduct": {
      const p = await mine(a.id);
      if (p.status !== "unpaid") fail("This listing is already paid.");
      return open(p.id, p.home);
    }
    // Back from the payment page: ask Dodo Payments directly, in case their message has not arrived yet.
    case "checkProduct": {
      const p = await mine(a.id);
      if (p.status === "unpaid") {
        const [row] = await own("products?select=sessions&id=eq." + p.id);
        for (const id of (row?.sessions || []).slice(-5)) {
          const s = await dodo.session(id).catch(() => null);
          if (s?.payment_status === "succeeded" && s.payment_id) {
            await paid(p.id, id, s.payment_id);
            break;
          }
        }
      }
      return { received: true, status: (await mine(a.id)).status };
    }
    case "voteProduct":
      if (![-1, 0, 1].includes(a.vote)) fail("Invalid vote.");
      try {
        await db("rpc/vote_product", { pid: uuid(a.id), vote: a.vote });
      } catch {
        fail("Your vote could not be saved. Please refresh and try again.");
      }
      return { received: true };
    case "reviewProduct":
      try {
        await db("rpc/review_product", {
          pid: uuid(a.id),
          approve: a.approve === true,
        });
      } catch {
        fail(
          "This could not be saved. It may already be handled, so please refresh.",
        );
      }
      return { received: true };
  }
  const [rows, scores, votes, left] = await Promise.all([
    db(
      "products?" +
        shown +
        "&status=eq.live&live_until=gt.now&order=created_at.desc&limit=500",
    ),
    db("rpc/product_scores", {}),
    me ? db("product_votes?select=product_id,value&user_id=eq." + me) : [],
    dodo.mode === "live" ? db("rpc/free_listings_left", {}) : 0,
  ]);
  const total = new Map(scores.map((s) => [s.product_id, Number(s.score)])),
    chosen = new Map(votes.map((v) => [v.product_id, v.value]));
  const tidy = ({ owner, created_at, ...p }) => ({
    ...p,
    mine: owner === me,
    time: Date.parse(created_at),
    score: total.get(p.id) || 0,
    vote: chosen.get(p.id) || 0,
  });
  return {
    received: true,
    mode: dodo.mode,
    admin,
    prices,
    free: left,
    // Most liked first. Paying more never changes the order.
    items: rows.map(tidy).sort((x, y) => y.score - x.score || y.time - x.time),
    mine: me
      ? (
          await db(
            "products?" +
              shown +
              "&status=neq.live&owner=eq." +
              me +
              "&order=created_at.desc&limit=20",
          )
        ).map(tidy)
      : [],
    review: admin
      ? (
          await db(
            "products?" +
              shown +
              "&status=eq.review&order=created_at&limit=100",
          )
        ).map(tidy)
      : [],
  };
}
// Live listings that also paid for the home page. The home page still opens if this cannot be read.
async function homeListings() {
  if (dodo.mode !== "live") return [];
  try {
    return await ask(
      "products?select=name,url,logo,about&home=is.true&status=eq.live&live_until=gt.now&order=created_at.desc&limit=40",
    );
  } catch {
    return [];
  }
}
// Free places left, for the wording on the home page.
async function freeLeft() {
  if (dodo.mode !== "live") return 5;
  return ask("rpc/free_listings_left", {}).catch(() => 0);
}
// A message from Dodo Payments, already checked by the caller.
async function paymentEvent({ type, data }) {
  if (type === "payment.succeeded" && data?.metadata?.listing_id) {
    const status = await paid(
      uuid(data.metadata.listing_id),
      data.checkout_session_id || "",
      data.payment_id,
    );
    if (!status)
      console.warn("Payment does not match a listing", data.payment_id);
  } else if (type === "refund.succeeded" && !data.is_partial)
    await own("rpc/product_refunded", { payment: data.payment_id });
}
const ops = [
  "products",
  "listProduct",
  "payProduct",
  "checkProduct",
  "voteProduct",
  "reviewProduct",
];
module.exports = {
  products,
  ops,
  homeListings,
  freeLeft,
  paymentEvent,
  mode: dodo.mode,
  prices,
};
