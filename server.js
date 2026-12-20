// Integration harness. Production uses Next's own server and pages/api.
const next = require("next");
const http = require("node:http");
const demo = process.env.DEMO_MODE === "1" ? require("./demo") : null;
const app = next({ dev: false });
const handle = app.getRequestHandler();
app.prepare().then(() => {
  http
    .createServer((req, res) =>
      demo && req.url === "/api" ? demo(req, res) : handle(req, res),
    )
    .listen(Number(process.env.PORT), "127.0.0.1");
});
