const authenticate = require("../auth"),
  { renew, revoke } = authenticate,
  { community, identity } = require("../community");
function check(v) {
  if (!v) throw Error("Invalid request");
}
module.exports = async function handler(req, res) {
  try {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    check(
      req.method === "POST" &&
        req.headers["content-type"]?.split(";")[0] === "application/json",
    );
    let a = req.body;
    if (a === undefined) {
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length < 30000);
      }
      a = JSON.parse(raw);
    } else if (typeof a === "string" || Buffer.isBuffer(a))
      a = JSON.parse(a.toString());
    check(
      a &&
        typeof a === "object" &&
        !Array.isArray(a) &&
        JSON.stringify(a).length < 30000,
    );
    const cookie = (name, value, age) =>
      name +
      "=" +
      value +
      "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
      age +
      (req.socket.encrypted || req.headers["x-forwarded-proto"] === "https"
        ? "; Secure"
        : "");

    const cookies = req.headers.cookie || "",
      read = (name) =>
        cookies.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"))?.[1],
      jar = {},
      put = (name, value, age) => {
        jar[name] = cookie(name, value, age);
        res.setHeader("Set-Cookie", Object.values(jar));
      },
      // The pass lasts an hour. The renewal key keeps the member signed in until they sign out.
      remember = (token, refresh) => {
        put("unsolved_access", token, 3600);
        if (refresh) put("unsolved_refresh", refresh, 34560000);
      },
      forget = () => {
        put("unsolved_access", "", 0);
        put("unsolved_refresh", "", 0);
      };
    let token = req.headers["x-unsolved-session"] || read("unsolved_access"),
      refresh = read("unsolved_refresh");
    let verifiedEmail,
      me = null,
      tabSession;
    if (["login", "onboard"].includes(a.op)) {
      const { refresh: issued, userId, ...auth } = await authenticate(a);
      const keepsCookies = read("unsolved_probe") === "1";
      if (auth.sent) put("unsolved_probe", "1", 1200);
      // Between verifying the email and saving the profile, hold the key with the account it belongs to.
      if (auth.setup && issued && keepsCookies)
        put("unsolved_pending", userId + "." + issued, 3600);
      if (!auth.profile) return res.end(JSON.stringify(auth));
      token = auth.token;
      me = auth.profile.id;
      const pending = read("unsolved_pending"),
        own = pending?.startsWith(me + ".") && pending.slice(me.length + 1);
      if (keepsCookies) {
        forget();
        remember(token, issued || own);
      } else tabSession = token;
      if (pending) put("unsolved_pending", "", 0);
      refresh = null;
    } else if (a.op === "logout") {
      if (!token && refresh) token = (await renew(refresh).catch(() => null))?.token;
      if (token) await revoke(token);
      token = refresh = null;
      forget();
    }
    let verified = token ? await identity(token) : null;
    if (!verified?.id && refresh) {
      const fresh = await renew(refresh);
      if (fresh) {
        token = fresh.token;
        // Save the new key first: the old one stops working as soon as it is used.
        remember(token, fresh.refresh);
        verified = await identity(token);
      }
    }
    if (verified?.id) {
      me = verified.id;
      verifiedEmail = verified.email_confirmed_at ? verified.email : null;
    } else {
      if (token || refresh) forget();
      token = me = null;
    }
    const data = await community(a, me, token);
    if (data.self) data.self.verifiedEmail = verifiedEmail;
    res.end(JSON.stringify({ ...data, tabSession }));
  } catch (e) {
    res.statusCode = 400;
    res.end(
      JSON.stringify({
        error: e.safe || "Could not load community data. Please retry.",
      }),
    );
  }
};
