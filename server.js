if (process.env.DEMO_MODE === "1") {
  require("./demo");
  return;
}
const http = require("node:http"),
  fs = require("node:fs"),
  authenticate = require("./auth"),
  { community, identity } = require("./community");
function check(v) {
  if (!v) throw Error("Invalid request");
}
http
  .createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
      let path = req.url.split("?")[0];
      if (path != "/api") {
        res.setHeader("Cache-Control", "no-cache");
        if (path == "/") path = "/index.html";
        check(/^\/[\w.-]+\.(html|js|css|jpg|woff2|svg)$/.test(path));
        res.setHeader(
          "Content-Type",
          {
            html: "text/html; charset=utf-8",
            js: "text/javascript",
            css: "text/css",
            woff2: "font/woff2",
            jpg: "image/jpeg",
            svg: "image/svg+xml",
          }[path.split(".").pop()],
        );
        return res.end(fs.readFileSync("public" + path));
      }
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json");
      check(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json",
      );
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length < 30000);
      }
      const a = JSON.parse(raw);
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
      let me = null,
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
      } else if (token) {
        me = await identity(token);
        if (!me) {
          token = null;
          res.setHeader("Set-Cookie", cookie("unsolved_access", "", 0));
        }
      }
      const data = await community(a, me, token);
      res.end(JSON.stringify({ ...data, tabSession }));
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: e.safe || "Could not load community data. Please retry.",
        }),
      );
    }
  })
  .listen(process.env.PORT || 3000, "0.0.0.0");
