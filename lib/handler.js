const authenticate = require("../auth"),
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

    const cookies = req.headers.cookie || "";
    let token =
      req.headers["x-unsolved-session"] ||
      cookies.match(/(?:^|;\s*)unsolved_access=([^;]+)/)?.[1];
    let verifiedEmail,
      me = null,
      tabSession;
    if (["login", "onboard"].includes(a.op)) {
      const auth = await authenticate(a);
      if (auth.sent)
        res.setHeader("Set-Cookie", cookie("unsolved_probe", "1", 1200));
      if (!auth.profile) return res.end(JSON.stringify(auth));
      token = auth.token;
      me = auth.profile.id;
      if (/(?:^|;\s*)unsolved_probe=1(?:;|$)/.test(cookies))
        res.setHeader("Set-Cookie", cookie("unsolved_access", token, 3600));
      else tabSession = token;
    } else if (a.op === "logout") {
      token = null;
      res.setHeader("Set-Cookie", cookie("unsolved_access", "", 0));
    }
    if (token) {
      const verified = await identity(token);
      me = verified?.id;
      verifiedEmail = verified?.email_confirmed_at ? verified.email : null;
      if (!me) {
        token = null;
        res.setHeader("Set-Cookie", cookie("unsolved_access", "", 0));
      }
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
