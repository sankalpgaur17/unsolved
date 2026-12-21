const { chromium } = require("playwright"),
  http = require("node:http"),
  { spawn } = require("node:child_process"),
  assert = require("node:assert/strict");
let profile;
const category = { id: crypto.randomUUID(), name: "Education" };
const existing = {
  id: "00000000-0000-4000-8000-000000000002",
  display_name: "Returning User",
  username: "returning",
};
const tables = {
  problems: [],
  member_links: [],
  comments: [],
  problem_bookmarks: [],
  problem_followers: [],
  problem_reactions: [],
  connection_requests: [],
  notifications: [],
  user_badges: [],
  badges: [],
  profile_contacts: [],
  notification_preferences: [],
};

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
          id: body.email.startsWith("returning")
            ? "00000000-0000-4000-8000-000000000002"
            : "00000000-0000-4000-8000-000000000001",
        },
        access_token: body.email.startsWith("returning")
          ? "returning-token"
          : "private-test-token",
      }),
    );
  }
  const url = new URL(req.url, "http://localhost");
  const table = url.pathname.split("/").pop();
  const send = (x) => res.end(JSON.stringify(x));
  const user =
    req.headers.authorization === "Bearer private-test-token"
      ? "00000000-0000-4000-8000-000000000001"
      : req.headers.authorization === "Bearer returning-token"
        ? "00000000-0000-4000-8000-000000000002"
        : null;
  if (table === "categories") return send([category]);
  if (table === "profiles" && req.method === "PATCH") {
    Object.assign(existing, body);
    return res.end();
  }
  if (table === "profiles" && req.method === "GET")
    return send(
      [existing, profile].filter(
        (p) =>
          p &&
          (!url.searchParams.has("id") ||
            url.searchParams.get("id") === "eq." + p.id),
      ),
    );
  if (table === "published_problems")
    return send(
      tables.problems
        .filter((p) => !p.is_draft)
        .map((p) => ({ ...p, author_id: p.is_anonymous ? null : p.author_id })),
    );
  if (table === "published_comments")
    return send(
      tables.comments.map((c) => ({
        ...c,
        is_problem_author:
          tables.problems.find((x) => x.id === c.problem_id)?.author_id ===
          c.author_id,
      })),
    );
  if (table === "problem_reaction_counts") return send([]);
  if (["badges", "user_badges"].includes(table)) return send(tables[table]);
  if (!user) {
    res.statusCode = 403;
    return send({});
  }
  if (table === "user")
    return send({
      id: user,
      email: "test@example.org",
      email_confirmed_at: new Date().toISOString(),
    });
  if (table === "get_visible_contacts") return send([]);
  if (table === "direct_contacts") return send(tables.profile_contacts);
  if (table === "is_admin") return send(false);
  if (tables[table]) {
    let rows = tables[table];
    if (req.method === "POST") {
      if (table === "connection_requests") {
        tables.notifications.push({
          id: crypto.randomUUID(),
          user_id: "00000000-0000-4000-8000-000000000002",
          problem_id: body.problem_id,
          message: "Someone has a solution",
        });
      }
      if (table === "member_links") body.sender = user;
      rows.push({
        ...body,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        status: body.status || "pending",
      });
      if (req.headers.prefer === "return=representation")
        return send([rows.at(-1)]);
      return res.end();
    }
    const matches = (x) =>
      [...url.searchParams].every(
        ([k, v]) => !v.startsWith("eq.") || String(x[k]) === v.slice(3),
      );
    if (req.method === "DELETE") {
      const removed = rows.filter(matches);
      tables[table] = rows.filter((x) => !matches(x));
      if (req.headers.prefer === "return=representation")
        return send(removed.map(({ id, is_draft }) => ({ id, is_draft })));
      return res.end();
    }
    if (req.method === "PATCH") {
      const updated = rows.filter(matches);
      updated.forEach((x) => Object.assign(x, body));
      if (req.headers.prefer === "return=representation") return send(updated);
      return res.end();
    }
    return send(
      rows.filter(matches).filter((x) => !x.user_id || x.user_id === user),
    );
  }
  if (table !== "profiles") {
    res.statusCode = 404;
    return send({});
  }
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
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:3019" });
    page.setDefaultTimeout(5000);
    const click = (t) =>
      page.getByRole("button", { name: t, exact: true }).click();
    await page.goto("http://127.0.0.1:3019");
    await page.waitForSelector("#feedback:enabled");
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
        await page.request.get("http://127.0.0.1:3019/");
        break;
      } catch {
        await page.waitForTimeout(100);
      }
    }
    const invalid = await page.request.post("http://127.0.0.1:3019/api", {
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
    await page.waitForSelector("#feedback:enabled");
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
    await page.keyboard.press("Escape");
    await click("Post a problem");
    await page.fill("[name=title]", "Community test");
    await page.fill("textarea", "Sample description");
    await page.selectOption("[name=category]", "Education");
    await page.check("[name=anon]");
    await click("Publish");
    await page.waitForSelector("h2 a:text('Community test')");
    assert.equal(
      tables.problems[0].author_id,
      "00000000-0000-4000-8000-000000000002",
    );
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    await page.waitForSelector("h2 a:text('Community test')");
    assert.equal(await page.evaluate(() => d.posts[0].person), null);
    await page.evaluate(() => react(d.posts[0].id, "save", false));
    assert.equal(tables.problem_bookmarks.length, 1);
    await page.evaluate(() => react(d.posts[0].id, "save", false));
    assert.equal(tables.problem_bookmarks.length, 0);
    await page.evaluate(() => react(d.posts[0].id, "follow", false));
    await page.evaluate(() => react(d.posts[0].id, "urgent", false));
    assert.equal(tables.problem_followers.length, 1);
    assert.equal(tables.problem_reactions[0].reaction_type, "needs_attention");
    await page.evaluate(() =>
      api({ op: "comment", id: d.posts[0].id, text: "First reply" }),
    );
    assert.equal(tables.comments[0].content, "First reply");
    const sender = await browser.newPage();
    sender.setDefaultTimeout(6000);
    await sender.addInitScript(() =>
      sessionStorage.setItem("unsolved-session", "private-test-token"),
    );
    await sender.goto("http://127.0.0.1:3019");
    await sender.waitForSelector("#list .pc-side");
    const postId = tables.problems[0].id;
    const path = "/problems/" + postId;
    const html = await (await page.request.get(path)).text();
    assert.match(html, /<h1>Community test<\/h1>/);
    assert(
      html.includes("First reply") && html.includes("DiscussionForumPosting"),
    );
    assert(
      !html.includes("Returning User") && !html.includes("test@example.org"),
    );
    const sitemap = await (await page.request.get("/sitemap.xml")).text();
    assert(sitemap.includes(path));
    assert(html.includes('rel="canonical"') && html.includes(path));
    await sender.evaluate((id) => api({ op: "request", id }), postId);
    assert.equal(await sender.evaluate(() => d.requests[0].person), null);
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    await click("Connections");
    await click("Accept");
    await page.waitForSelector("text=Received · Accepted");
    assert.equal(tables.connection_requests[0].status, "accepted");
    assert.equal(await page.evaluate(() => d.self.notes[0].id), postId);
    await sender.reload();
    await sender.waitForSelector("#list .pc-side");
    assert.equal(await sender.evaluate(() => d.requests[0].person), null);
    await page.evaluate(() =>
      api({
        op: "profile",
        name: "Updated",
        Email: "test@example.org",
        Emaillevel: 3,
        accepted: true,
      }),
    );
    assert.equal(tables.profile_contacts[0].visibility, "connections_only");
    assert.equal(
      tables.notification_preferences[0].email_connection_accepted,
      true,
    );
    const denied = await sender.evaluate(async (id) => {
      try {
        await api({ op: "delete", id });
        return false;
      } catch (e) {
        return e.message;
      }
    }, postId);
    assert.match(denied, /Nothing was deleted/);
    assert.equal(tables.problems.length, 1);
    await page.keyboard.press("Escape");
    await click("More actions");
    await click("Delete problem");
    await click("Cancel");
    assert.equal(tables.problems.length, 1);
    await click("Edit problem");
    await click("Delete");
    await click("Delete problem");
    await page.waitForSelector("text=Problem deleted");
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    await page.waitForSelector(".welcome");
    assert.equal(tables.problems.length, 0);
    assert.equal((await page.request.get(path)).status(), 404);
    assert(
      !(await (await page.request.get("/sitemap.xml")).text()).includes(path),
    );
    const action = (name) =>
      sender.getByRole("button", { name, exact: true }).click();
    await action("Connections");
    await sender.fill("[name=handle]", "@returning");
    await action("Find member");
    await action("Follow");
    await sender.waitForSelector("text=Unfollow");
    assert.equal(tables.member_links[0].kind, "follow");
    await action("Connect");
    await sender.waitForSelector("text=Request sent");
    assert.equal(await sender.locator("a[href^='mailto:']").count(), 0);
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    await click("Connections");
    await click("Accept");
    await page.waitForSelector("text=Disconnect");
    await sender.reload();
    await sender.waitForSelector("#feedback:enabled");
    await action("Connections");
    await sender.fill("[name=handle]", "@returning");
    await action("Find member");
    await sender.waitForSelector("a[href^='mailto:']");
    await action("Unfollow");
    await action("Connected");
    await action("Disconnect");
    await sender.waitForFunction(() => d.network.length === 0);
    tables.problems.push({
      id: "ba5e1200-1eed-4a11-8820-000000000001",
      title: "Starter prompt",
      description: "Prompt description",
      category_id: category.id,
      is_anonymous: true,
      author_id: null,
      created_at: new Date().toISOString(),
    });
    await sender.reload();
    await sender.waitForSelector("#list .pc-side");
    assert.doesNotMatch(await sender.innerText("#list"), /Anonymous|Updated/);
    await sender.click("#list h2 a");
    await sender.waitForSelector("dialog.drawer");
    assert.doesNotMatch(await sender.innerText("dialog"), /I have a solution/);
    console.log(
      "OTP, community, delete authorization, cancellation and persistence passed",
    );
  } finally {
    await browser?.close();
    server.kill();
    mock.close();
  }
});
