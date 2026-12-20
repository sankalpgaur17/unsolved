const { chromium } = require("playwright"),
  http = require("node:http"),
  { spawn } = require("node:child_process"),
  assert = require("node:assert/strict");
let profile;
const mock = http.createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const body = JSON.parse(raw || "{}");
  if (req.url === "/auth/v1/otp") return res.end("{}");
  if (req.url === "/auth/v1/verify") {
    if (body.token !== "012345" || body.type !== "email") res.statusCode = 403;
    return res.end(
      JSON.stringify({
        user: {
          email: body.email,
          id: body.email.startsWith("returning") ? "u2" : "u1",
        },
        access_token: "private-test-token",
      }),
    );
  }
  if (req.headers.authorization !== "Bearer private-test-token")
    res.statusCode = 403;
  if (req.url === "/auth/v1/user")
    return res.end(
      JSON.stringify({
        id: "u1",
        email: "test@example.org",
        email_confirmed_at: new Date().toISOString(),
      }),
    );
  if (req.url.includes("id=eq.u2"))
    return res.end(
      JSON.stringify([
        { id: "u2", display_name: "Returning User", username: "returning" },
      ]),
    );
  if (req.method === "POST") {
    if (body.username === "taken") res.statusCode = 409;
    else profile = body;
  }
  res.end(JSON.stringify(profile ? [profile] : []));
});
mock.listen(0, "127.0.0.1", async () => {
  const launch = () =>
    spawn(process.execPath, ["server.js"], {
      env: {
        ...process.env,
        PORT: "3019",
        DB: ":memory:",
        DEMO_MODE: "0",
        SUPABASE_URL: "http://127.0.0.1:" + mock.address().port,
      },
    });
  let server = launch();
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox"],
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const click = (t) =>
      page.getByRole("button", { name: t, exact: true }).click();
    await page.goto("http://localhost:3019");
    await click("Post a problem");
    await page.fill("[name=email]", "test@example.org");
    await click("Send code");
    const verify = async (code) => {
      await page.fill("[name=code]", code);
      await click("Verify code");
    };
    // Simulate a preview gateway stripping every app cookie.
    await page.waitForSelector("[name=code]");
    await page.context().clearCookies();
    await verify("000000");
    await page.waitForSelector('.error:text("Invalid")');
    await verify("012345");
    await page.fill("[name=name]", "Example");
    // Lose all app memory and cookies between verification and profile creation.
    const stopped = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await stopped;
    server = launch();
    await page.context().clearCookies();
    for (let i = 0; i < 50; i++) {
      try {
        await page.request.get("http://localhost:3019/");
        break;
      } catch {
        await page.waitForTimeout(100);
      }
    }
    const invalid = await page.request.post("http://localhost:3019/api", {
      data: {
        op: "onboard",
        verification: "invalid",
        name: "Fake",
        handle: "fake",
      },
    });
    assert.ok((await invalid.json()).error);
    assert.equal(profile, undefined);
    await page.fill("[name=handle]", "taken");
    await click("Save profile");
    await page.waitForSelector('.error:text("taken")');
    await page.fill("[name=handle]", "example");
    await click("Save profile");
    await page.waitForSelector("[name=title]");
    await page.context().clearCookies();
    assert.equal(
      await page.evaluate(() => !!sessionStorage.getItem("unsolved-session")),
      true,
    );
    await page.reload();
    await click("Dashboard");
    await click("Sign out");
    await page.waitForSelector('button:text("Sign in")');
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("unsolved-session")),
      null,
    );
    await click("Sign in");
    await page.fill("[name=email]", "returning@example.org");
    await click("Send code");
    await verify("012345");
    await click("Dashboard");
    assert.equal(await page.evaluate(() => d.self.name), "Returning User");
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("unsolved-session")),
      null,
    );
    console.log("OTP flow passed");
  } finally {
    await browser?.close();
    server.kill();
    mock.close();
  }
});
