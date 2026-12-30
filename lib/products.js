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
  "select=id,owner,maker,name,url,logo,about,tags,home,free,status,live_until,created_at";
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
      where: [path.split("?")[0], r.status, issue.code]
        .filter(Boolean)
        .join(" "),
      badKey: r.status === 401 && key !== apikey,
    });
  }
  return raw ? JSON.parse(raw) : null;
}
// The server's own key, used only to record payments.
const own = (path, body) => {
  const key = process.env.SUPABASE_SECRET_KEY.trim();
  // A key copied while it was hidden holds dots instead of letters, and the public key cannot do this work.
  if (!/^(sb_secret_|eyJ)[\w.-]+$/.test(key))
    throw Object.assign(Error("Not a secret key"), { badKey: true });
  // Supabase takes its newer keys (sb_secret_…) in one header only; the older kind is needed in both.
  return ask(path, body, key, key.startsWith("sb_") ? null : key);
};
// Whether it renews, and when, is always read from Dodo Payments itself, so late messages cannot confuse it.
async function sync(sub) {
  const s = await dodo.subscription(sub);
  await own("rpc/product_renews", {
    sub,
    renewing:
      ["pending", "active", "past_due", "on_hold"].includes(s.status) &&
      !s.cancel_at_next_billing_date,
    day: s.next_billing_date || null,
  });
  return s;
}
// A first payment or a yearly renewal. Null when it is not about a listing.
async function paid(id, session, p) {
  const sub = p.subscription_id || null,
    status = await own("rpc/product_paid", {
      pid: id,
      session,
      payment: p.payment_id,
      sub,
    });
  if (!sub || !status) return status;
  // Paid twice, or paid for a listing that is gone: it must not be charged again.
  if (!["review", "live"].includes(status)) {
    console.warn("Payment to refund", p.payment_id, status);
    await dodo.end(sub);
  } else await sync(sub);
  return status;
}
// Asks Dodo Payments directly, in case their message has not arrived yet.
async function settle(id) {
  const [row] = await own("products?select=sessions&id=eq." + id);
  for (const session of (row?.sessions || []).slice(-5)) {
    const s = await dodo.session(session).catch(() => null);
    if (s?.payment_status === "succeeded" && s.payment_id)
      return paid(id, session, await dodo.payment(s.payment_id));
  }
}
const plan = async (id) =>
  (await own("products?select=subscription&id=eq." + id))[0]?.subscription;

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
// The admin is told what is wrong with the setup. Everyone else gets the usual short message.
async function products(a, me, token) {
  const seen = {};
  try {
    return await run(a, me, token, seen);
  } catch (e) {
    if (e.safe || !seen.admin) throw e;
    console.warn("SolvedBox setup", e.message);
    fail(
      e.badKey
        ? "SUPABASE_SECRET_KEY in Vercel is not right. Copy the secret key from Supabase again, save it, then redeploy."
        : "SolvedBox setup problem: " + (e.where || e.message).slice(0, 120),
    );
  }
}
async function run(a, me, token, seen) {
  if (dodo.mode === "off") return { received: true, mode: "off" };
  const db = (path, body) => ask(path, body, apikey, token);
  const admin = me ? (await db("rpc/is_admin", {})) === true : false;
  seen.admin = admin;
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
      if (p.status !== "unpaid" || (await settle(p.id)))
        fail("This listing is already paid. Please refresh the page.");
      return open(p.id, p.home);
    }
    // Back from the payment page.
    case "checkProduct": {
      const p = await mine(a.id);
      if (p.status === "unpaid") await settle(p.id);
      return { received: true, status: (await mine(a.id)).status };
    }
    case "renewProduct": {
      const p = await mine(a.id),
        sub = await plan(p.id);
      if (!sub || !["review", "live"].includes(p.status))
        fail("This listing has no auto-renewal.");
      try {
        await dodo.autoRenew(sub, a.on === true);
        await sync(sub);
      } catch (e) {
        console.warn("Auto-renewal", e.message);
        fail("Auto-renewal could not be changed. Please try again.");
      }
      return { received: true };
    }
    case "cardProduct": {
      const sub = await plan((await mine(a.id)).id);
      try {
        const { customer } = await dodo.subscription(sub);
        return {
          received: true,
          pay: await dodo.portal(customer.customer_id),
        };
      } catch (e) {
        console.warn("Card page", e.message);
        fail("The payment page could not be opened. Please try again.");
      }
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
      if (!admin) fail("Only the admin can do this.");
      // A listing that is taken down must never be charged again, so that comes first.
      if (a.approve !== true) {
        const sub = await plan(uuid(a.id));
        try {
          if (sub) {
            await dodo.end(sub);
            await sync(sub);
          }
        } catch (e) {
          console.warn("Ending", e.message);
          fail(
            "The subscription could not be cancelled, so nothing was changed. Please try again.",
          );
        }
      }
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
  const [rows, scores, votes, left, plans] = await Promise.all([
    db(
      "products?" +
        shown +
        "&status=eq.live&live_until=gt.now&order=created_at.desc&limit=500",
    ),
    db("rpc/product_scores", {}),
    me ? db("product_votes?select=product_id,value&user_id=eq." + me) : [],
    dodo.mode === "live" ? db("rpc/free_listings_left", {}) : 0,
    me
      ? own(
          "products?select=id,renews,next_payment&subscription=not.is.null&owner=eq." +
            me,
        )
      : [],
  ]);
  const total = new Map(scores.map((s) => [s.product_id, Number(s.score)])),
    chosen = new Map(votes.map((v) => [v.product_id, v.value]));
  const renewal = new Map(plans.map((p) => [p.id, p]));
  const day = (t) => (t ? Date.parse(t) : 0);
  const tidy = ({ owner, created_at, live_until, ...p }) => ({
    ...p,
    mine: owner === me,
    time: Date.parse(created_at),
    score: total.get(p.id) || 0,
    vote: chosen.get(p.id) || 0,
    ...(owner === me && {
      until: day(live_until),
      ...(renewal.has(p.id) && {
        renews: renewal.get(p.id).renews,
        next: day(renewal.get(p.id).next_payment),
      }),
    }),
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
              "&owner=eq." +
              me +
              "&order=created_at.desc&limit=100",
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
// The same Dodo Payments account may sell other things, so anything that is not a listing is ignored.
async function paymentEvent({ type, data }) {
  if (type === "payment.succeeded") {
    const id = data.metadata?.listing_id;
    if ((!id && !data.subscription_id) || data.is_update_payment_method) return;
    const status = await paid(
      id ? uuid(id) : null,
      data.checkout_session_id || "",
      data,
    );
    if (id && !status)
      console.warn("Payment does not match a listing", data.payment_id);
  } else if (type === "refund.succeeded" && !data.is_partial) {
    const [row] = await own(
      "products?select=subscription&payments=cs." +
        encodeURIComponent(`{"${data.payment_id}"}`),
    );
    if (!row) return;
    // Money given back means no charge next year either.
    if (row.subscription) await dodo.end(row.subscription);
    await own("rpc/product_refunded", { payment: data.payment_id });
  } else if (type.startsWith("subscription.") && data.subscription_id) {
    const [row] = await own(
      "products?select=id&subscription=eq." +
        encodeURIComponent(data.subscription_id),
    );
    if (row) await sync(data.subscription_id);
  }
}
const ops = [
  "products",
  "listProduct",
  "payProduct",
  "checkProduct",
  "renewProduct",
  "cardProduct",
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
