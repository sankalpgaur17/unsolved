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
  for (const [k, v] of attempts) if (v.end <= Date.now()) attempts.delete(k);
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
  if (r.status === 401 || (r.status === 403 && path === "/auth/v1/user"))
    throw new AuthError(
      "Your verification is no longer valid. Request a new code.",
    );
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
      // Revalidate directly with Supabase. No local pending-session lookup.
      const token = a.verification;
      if (typeof token !== "string" || !token)
        throw new AuthError(
          "This page is out of date. Reload it and request a new code.",
        );
      const verified = await call("/auth/v1/user", undefined, token);
      if (!verified.id || !verified.email || !verified.email_confirmed_at)
        throw new AuthError("Verify your email before continuing.");
      const name = String(a.name || "").trim(),
        username = String(a.handle || "")
          .trim()
          .toLowerCase();
      if (!name || name.length > 80 || !/^\w{3,25}$/.test(username))
        throw new AuthError(
          "Enter your name and a username with 3–25 letters, numbers or underscores.",
        );
      const profile =
        (await findProfile(verified.id, token)) ||
        (
          await call(
            "/rest/v1/profiles",
            { id: verified.id, display_name: name, username },
            token,
          )
        )[0];
      if (profile?.id !== verified.id)
        throw new AuthError("Could not save the profile. Try again.");
      return { profile, token };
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
    const { user, access_token, refresh_token } = await call("/auth/v1/verify", {
      email,
      token: a.code,
      type: "email",
    });
    if (!user?.id || !access_token || user.email?.toLowerCase() !== email)
      throw new AuthError("Email verification failed.");
    const profile = await findProfile(user.id, access_token);
    if (profile)
      return { profile, token: access_token, refresh: refresh_token };
    return {
      setup: true,
      verification: access_token,
      refresh: refresh_token,
      userId: user.id,
    };
  } catch (e) {
    return {
      error:
        e instanceof AuthError
          ? e.message
          : "Could not reach Supabase. Please try again.",
    };
  }
};

async function findProfile(id, token) {
  const [profile] = await call(
    "/rest/v1/profiles?id=eq." +
      encodeURIComponent(id) +
      "&select=id,username,display_name,bio",
    undefined,
    token,
  );
  return profile;
}

// Swap the long-lived renewal key for a fresh hourly pass. Null means Supabase no longer accepts the key;
// a temporary failure throws instead, so nobody is signed out because of an outage.
async function renew(refresh) {
  const r = await fetch(url + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { apikey, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if ([400, 401, 403].includes(r.status)) return null;
  if (!r.ok)
    throw Object.assign(new Error("renew"), {
      safe: "Sign-in service unavailable. Please retry.",
    });
  const { access_token, refresh_token } = await r.json();
  return access_token && refresh_token
    ? { token: access_token, refresh: refresh_token }
    : null;
}
// End this browser's session at Supabase too. Signing out here works even if that call fails.
const revoke = (token) =>
  fetch(url + "/auth/v1/logout?scope=local", {
    method: "POST",
    headers: { apikey, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(5000),
  }).catch(() => {});

module.exports.config = { url, apikey };
Object.assign(module.exports, { renew, revoke });
