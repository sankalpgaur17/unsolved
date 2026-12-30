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
// "off": nothing shows. "test": only the admin sees SolvedBox and pays with test cards. "live": open to everyone.
const mode = !ready ? "off" : live ? "live" : "test";
const base =
  env.DODO_PAYMENTS_BASE_URL ||
  (live ? "https://live.dodopayments.com" : "https://test.dodopayments.com");
async function call(path, body, method = body ? "POST" : "GET") {
  const r = await fetch(base + path, {
    method,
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
    // Indian banks show a yearly limit when a card or UPI is saved. 5,000 rupees instead of the usual 15,000.
    mandate_min_amount_inr_paise: 500000,
    return_url: page + "?listing=" + id,
    cancel_url: page + "?listing=" + id,
  });
const at = (kind, id) => `/${kind}/${encodeURIComponent(id)}`;
const session = (id) => call(at("checkouts", id));
const payment = (id) => call(at("payments", id));
const subscription = (id) => call(at("subscriptions", id));
// Off: no more charges, and the year already paid for stays. It can be turned on again until that year ends.
const autoRenew = (id, on) =>
  call(at("subscriptions", id), { cancel_at_next_billing_date: !on }, "PATCH");
// Ends it now, for a listing that is taken down or refunded. Asking twice is fine.
async function end(id) {
  const over = async () =>
    ["cancelled", "expired", "failed"].includes(
      (await subscription(id)).status,
    );
  if (await over()) return;
  await call(at("subscriptions", id), { status: "cancelled" }, "PATCH");
}
// Dodo Payments' own page where a customer changes their card.
const portal = async (customer) =>
  (await call(at("customers", customer) + "/customer-portal/session", {})).link;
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
module.exports = {
  mode,
  checkout,
  session,
  payment,
  subscription,
  autoRenew,
  end,
  portal,
  verify,
};
