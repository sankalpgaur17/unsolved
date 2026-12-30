// Dodo Payments: opens a checkout and checks that messages really come from them. Server only.
// Everything stays off until all five settings below are filled in on Vercel.
const { createHmac, timingSafeEqual } = require("node:crypto");
const env = process.env;
const live = env.DODO_PAYMENTS_ENVIRONMENT === "live_mode";
const ready = [
  "DODO_PAYMENTS_API_KEY",
  "DODO_PAYMENTS_WEBHOOK_KEY",
  "DODO_LISTING_PRODUCT",
  "DODO_HOME_PRODUCT",
  "SUPABASE_SECRET_KEY",
].every((k) => env[k]?.trim());
// "off": nothing shows. "test": only the admin sees Solvedbox and pays with test cards. "live": open to everyone.
const mode = !ready ? "off" : live ? "live" : "test";
const base =
  env.DODO_PAYMENTS_BASE_URL ||
  (live ? "https://live.dodopayments.com" : "https://test.dodopayments.com");
async function call(path, body) {
  const r = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + env.DODO_PAYMENTS_API_KEY.trim(),
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  if (!r.ok) {
    console.warn(
      "Dodo Payments",
      path.split("/")[1],
      r.status,
      (await r.text()).slice(0, 300),
    );
    throw Error("Dodo Payments refused the request");
  }
  return r.json();
}
const checkout = (id, home, page) =>
  call("/checkouts", {
    product_cart: [
      {
        product_id: (home
          ? env.DODO_HOME_PRODUCT
          : env.DODO_LISTING_PRODUCT
        ).trim(),
        quantity: 1,
      },
    ],
    metadata: { listing_id: id },
    return_url: page + "?listing=" + id,
    cancel_url: page + "?listing=" + id,
  });
const session = (id) => call("/checkouts/" + encodeURIComponent(id));
// Standard Webhooks: an HMAC of "id.time.body", refused when older than five minutes.
function verify(headers, raw) {
  const id = headers["webhook-id"],
    time = headers["webhook-timestamp"],
    given = String(headers["webhook-signature"] || "");
  if (!id || !time || !(Math.abs(Date.now() / 1000 - Number(time)) < 300))
    return null;
  const key = Buffer.from(
      env.DODO_PAYMENTS_WEBHOOK_KEY.trim().replace(/^whsec_/, ""),
      "base64",
    ),
    want = createHmac("sha256", key).update(`${id}.${time}.${raw}`).digest();
  const ok = given.split(" ").some((part) => {
    const [version, value] = part.split(",");
    const got = Buffer.from(value || "", "base64");
    return (
      version === "v1" &&
      got.length === want.length &&
      timingSafeEqual(got, want)
    );
  });
  return ok ? JSON.parse(raw) : null;
}
module.exports = { mode, checkout, session, verify };
