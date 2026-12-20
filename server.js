if (process.env.DEMO_MODE === "1") {
  require("./demo");
  return;
}
const http = require("node:http"),
  fs = require("node:fs"),
  api = require("./api/community");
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
        check(/^\/[\w.-]+\.(html|js|css|jpg|png|woff2|svg)$/.test(path));
        res.setHeader(
          "Content-Type",
          {
            html: "text/html; charset=utf-8",
            js: "text/javascript",
            css: "text/css",
            woff2: "font/woff2",
            jpg: "image/jpeg",
            png: "image/png",
            svg: "image/svg+xml",
          }[path.split(".").pop()],
        );
        return res.end(fs.readFileSync("public" + path));
      }
      return await api(req, res);
    } catch {
      res.writeHead(404);
      res.end("Not found");
    }
  })
  .listen(process.env.PORT || 3000, "0.0.0.0");
