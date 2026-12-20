// Honor the cloud runtime HTTPS proxy for Supabase fetch calls (Node 24).
if (process.env.HTTPS_PROXY || process.env.https_proxy) {
  require("node:http").setGlobalProxyFromEnv();
}
// Use only the public project key. Profile writes run as the verified user.
const url =
  process.env.SUPABASE_URL || "https://dtuveoddryssrgqgobry.supabase.co";
const apikey =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_DvPKH7IcM4gwigCQN9mHkQ_oPvxzhXa";
const { randomUUID } = require("node:crypto");
const pending = new Map();
class AuthError extends Error {}
const attempts = new Map();
function limit(key, max) {
  const now = Date.now(),
    old = attempts.get(key);
  if (!old || now > old.end) attempts.set(key, { count: 1, end: now + 60000 });
  else if (++old.count > max)
    throw new AuthError("Please wait a minute before trying again.");
}
setInterval(() => {
  for (const map of [pending, attempts])
    for (const [k, v] of map) if (v.end <= Date.now()) map.delete(k);
}, 60000).unref();
async function call(path, body, token) {
  const headers = { apikey, "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  if (path.startsWith("/rest") && body)
    headers.Prefer = "return=representation";
  const r = await fetch(url + path, {
    headers,
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (r.status === 429)
    throw new AuthError("Too many requests. Wait a minute and try again.");
  if (r.status === 409)
    throw new AuthError("That username is taken. Choose another.");
  if (!r.ok)
    throw new AuthError(
      path.endsWith("/verify")
        ? "Invalid or expired code. Check your email or request a new code."
        : "Sign-in service unavailable. Please try again.",
    );
  return r.json();
}
module.exports = async function authenticate(a, req) {
  try {
    if (a.op === "onboard") {
      const key = req.headers.cookie?.match(/(?:^|; )setup=([\w-]+)/)?.[1],
        stage = pending.get(key);
      if (!stage || stage.end <= Date.now())
        throw new AuthError("Setup expired. Sign in again.");
      const name = String(a.name || "").trim(),
        username = String(a.handle || "")
          .trim()
          .toLowerCase();
      if (!name || name.length > 80 || !/^\w{3,25}$/.test(username))
        throw new AuthError(
          "Enter your name and a username with 3–25 letters, numbers or underscores.",
        );
      const [profile] = await call(
        "/rest/v1/profiles",
        { id: stage.id, display_name: name, username },
        stage.token,
      );
      pending.delete(key);
      return { profile, email: stage.email };
    }
    const email = String(a.email || "")
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      throw new AuthError("Enter a valid email.");
    if (a.code === undefined) {
      limit("send:" + email, 1);
      await call("/auth/v1/otp", { email, create_user: true });
      return { sent: true };
    }
    limit("verify:" + email, 6);
    if (!/^\d{6}$/.test(a.code))
      throw new AuthError("Enter the six-digit code.");
    const { user, access_token } = await call("/auth/v1/verify", {
      email,
      token: a.code,
      type: "email",
    });
    if (!user?.id || !access_token || user.email?.toLowerCase() !== email)
      throw new AuthError("Email verification failed.");
    const [profile] = await call(
      "/rest/v1/profiles?id=eq." +
        encodeURIComponent(user.id) +
        "&select=id,username,display_name,bio",
      undefined,
      access_token,
    );
    if (profile) return { profile, email };
    const key = randomUUID();
    pending.set(key, {
      id: user.id,
      email,
      token: access_token,
      end: Date.now() + 600000,
    });
    return { key };
  } catch (e) {
    return {
      error:
        e instanceof AuthError
          ? e.message
          : "Could not reach Supabase. Please try again.",
    };
  }
};
