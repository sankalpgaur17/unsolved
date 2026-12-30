const { launch: openBrowser } = require("./test-browser"),
  http = require("node:http"),
  { spawn } = require("node:child_process"),
  assert = require("node:assert/strict");
let profile,
  refreshes = 0,
  outage = false;
const live = new Set(); // renewal keys that still work
const issue = (name) => {
  const key = name + "-renew-" + ++refreshes;
  live.add(key);
  return key;
};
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
  if (req.url === "/auth/v1/token?grant_type=refresh_token") {
    if (outage) res.statusCode = 503;
    else if (!live.delete(body.refresh_token)) res.statusCode = 400;
    if (res.statusCode !== 200) return res.end("{}");
    const name = body.refresh_token.split("-renew-")[0];
    return res.end(
      JSON.stringify({
        access_token: name + "-token",
        refresh_token: issue(name),
      }),
    );
  }
  if (req.url.startsWith("/auth/v1/logout")) {
    live.clear();
    return res.end();
  }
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
        refresh_token: issue(
          body.email.startsWith("returning") ? "returning" : "private-test",
        ),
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
    return send([{ id: existing.id }]);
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
  if (table === "my_followers")
    return send(
      tables.member_links
        .filter((l) => l.recipient === user)
        .map((l) => ({ member_id: l.sender })),
    );
  if (table === "is_admin") return send(false);
  if (tables[table]) {
    let rows = tables[table];
    if (req.method === "POST") {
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
  // Next needs a moment to listen after spawn; wait instead of racing the first request.
  const ready = async () => {
    for (let i = 0; i < 100; i++) {
      try {
        await fetch("http://127.0.0.1:3019/robots.txt");
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    throw new Error("Server did not start");
  };
  let server = launch();
  process.on("exit", () => server.kill());
  await ready();
  let browser;
  try {
    browser = await openBrowser();
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:3019" });
    page.setDefaultTimeout(5000);
    if (process.env.LOUD) page.on("pageerror", (e) => console.log(e.stack));
    const click = (t) =>
      page.getByRole("button", { name: t, exact: true }).first().click();
    await page.goto("http://127.0.0.1:3019");
    await page.waitForSelector("#feedback:enabled");
    await click("More options");
    await page.fill("[name=email]", "test@example.org");
    await click("Send sign-in code");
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
    await ready();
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
    await page.waitForSelector("dialog [name=title]");
    await page.context().clearCookies();
    assert.equal(
      await page.evaluate(() => !!sessionStorage.getItem("unsolved-session")),
      true,
    );
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    await page
      .locator("#sidebar")
      .getByRole("button", { name: "Sign out" })
      .click();
    await page.waitForSelector('button:text("Sign in")');
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("unsolved-session")),
      null,
    );
    await click("Sign in");
    await page.fill("[name=email]", "returning@example.org");
    await click("Send sign-in code");
    await verify("012345");
    await page.waitForFunction(() => d.self?.name);
    assert.equal(await page.evaluate(() => d.self.name), "Returning User");
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("unsolved-session")),
      null,
    );
    // Staying signed in: the hourly pass runs out, and the browser renews it by itself.
    const jar = async () =>
      Object.fromEntries(
        (await page.context().cookies()).map((c) => [c.name, c]),
      );
    const signedIn = async () => {
      await page.reload();
      await page.waitForSelector("#feedback:enabled");
      return page.evaluate(() => d.self?.name || null);
    };
    let kept = (await jar()).unsolved_refresh;
    assert(kept.httpOnly, "page scripts cannot read the renewal key");
    assert(kept.expires - Date.now() / 1000 > 360 * 86400, "lasts a year");
    for (let hour = 0; hour < 2; hour++) {
      await page.context().clearCookies({ name: "unsolved_access" });
      assert.equal(await signedIn(), "Returning User", "still signed in");
      const next = (await jar()).unsolved_refresh;
      assert.notEqual(next.value, kept.value, "the key is replaced each time");
      kept = next;
    }
    // A pass that Supabase no longer accepts is renewed too.
    await page.context().addCookies([
      { ...(await jar()).unsolved_access, value: "expired" },
    ]);
    assert.equal(await signedIn(), "Returning User");
    // If Supabase is briefly down, nobody is signed out.
    await page.context().clearCookies({ name: "unsolved_access" });
    outage = true;
    await page.request.post("http://127.0.0.1:3019/api", { data: {} });
    outage = false;
    assert.equal(await signedIn(), "Returning User");
    await page.keyboard.press("Escape");
    await page.fill("#composer [name=title]", "Community test");
    await page.fill("#composer [name=body]", "Sample description #sample");
    await page.selectOption("#composer [name=category]", "Education");
    await page.check("#composer [name=anon]");
    await page.click("#composer .primary");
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
    await sender.waitForSelector("#list .fp-bar");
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
    await sender.evaluate(() => detail(d.posts[0].id));
    await sender.waitForSelector("dialog.drawer");
    assert.equal(await sender.locator("dialog button.person").count(), 0);
    assert.doesNotMatch(
      await sender.innerText("dialog"),
      /Connect|Follow|I have a solution/,
    );
    await sender.keyboard.press("Escape");
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    await page
      .locator("#sidebar")
      .getByRole("link", { name: "Profile", exact: true })
      .click();
    await page.getByRole("button", { name: "Edit profile" }).click();
    assert.equal(
      await page.inputValue("#account-body input[readonly]"),
      "test@example.org",
    );
    await page.fill("[name=name]", "Updated");
    await page.fill("[name=profession]", "Designer");
    await page.fill(
      "[name=LinkedIn]",
      "https://www.linkedin.com/in/returning/",
    );
    await page.setInputFiles("#photo-file", "public/11.jpg");
    await page.waitForSelector("#portrait img");
    await click("Save changes");
    await page.waitForSelector("#account img:not(.mark)");
    assert.equal(existing.profession, "Designer");
    assert.equal(tables.profile_contacts[0].contact_value, "returning");
    assert.equal(tables.profile_contacts[0].visibility, "hidden");
    assert(!tables.profile_contacts.some((x) => x.contact_type === "email"));
    await page
      .locator("#sidebar")
      .getByRole("link", { name: "Discussions" })
      .click();
    await page.waitForSelector("#account-body .thread-replies");
    assert.match(await page.innerText("#account-body"), /First reply/);
    await page.goto("http://127.0.0.1:3019");
    await page.waitForSelector("#feedback:enabled");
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
    await sender.fill("#query", "@returning");
    await sender.waitForSelector(".member-hit");
    assert(
      !(await sender.innerText("#profile-results")).includes(
        "test@example.org",
      ),
    );
    await sender.fill("#query", "");
    await sender.goto("http://127.0.0.1:3019/profile");
    await sender.locator("#account-body [aria-label=Following]").click();
    await sender.getByRole("heading", { name: "Following" }).waitFor();
    await sender.keyboard.press("Escape");
    await sender.goto("http://127.0.0.1:3019");
    await sender.waitForSelector("#list .fp-bar, .welcome");
    await sender.fill("#query", "@returning");
    await sender.locator("#profile-results .member-hit").first().click();
    await action("Follow");
    await sender.waitForSelector("text=Unfollow");
    assert.equal(tables.member_links[0].kind, "follow");
    assert.equal(
      await sender
        .getByRole("button", { name: "Connect", exact: true })
        .count(),
      0,
    );
    assert.equal(await sender.locator("a[href^='mailto:']").count(), 0);
    await sender.reload();
    await sender.waitForSelector("#feedback:enabled");
    await sender.goto("http://127.0.0.1:3019/profile");
    await sender.locator("#account-body [aria-label=Following]").click();
    await sender.locator("dialog[open] .person").first().click();
    await sender.waitForURL("**/members/returning");
    await page.goto("http://127.0.0.1:3019/profile");
    await page.waitForSelector("#account-body [aria-label=Followers]");
    assert.equal(
      await page.textContent("#account-body [aria-label=Followers] b"),
      "1",
    );
    await action("Unfollow");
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
    await sender.goto("http://127.0.0.1:3019");
    await sender.waitForSelector("#list .fp-bar");
    assert.doesNotMatch(await sender.innerText("#list"), /Anonymous|Updated/);
    await sender.evaluate(() => detail(d.posts[0].id));
    await sender.waitForSelector("dialog.drawer");
    assert.doesNotMatch(await sender.innerText("dialog"), /I have a solution/);
    // Signing out ends it here and at Supabase.
    const old = (await page.context().cookies()).find(
      (c) => c.name === "unsolved_refresh",
    );
    await page.goto("http://127.0.0.1:3019");
    await page.waitForSelector("#feedback:enabled");
    await page
      .locator("#sidebar")
      .getByRole("button", { name: "Sign out" })
      .click();
    await page.waitForSelector('button:text("Sign in")');
    assert.deepEqual(
      (await page.context().cookies()).filter((c) =>
        /unsolved_(access|refresh)/.test(c.name),
      ),
      [],
    );
    await page.context().addCookies([old]);
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    assert.equal(await page.evaluate(() => d.self), null, "the old key is dead");
    // A new member who has just made a profile stays signed in as well.
    await click("Sign in");
    await page.fill("[name=email]", "new@example.org");
    profile = undefined;
    await click("Send sign-in code");
    await page.fill("[name=code]", "012345");
    await click("Verify code");
    await page.fill("[name=name]", "New Member");
    await page.fill("[name=handle]", "newmember");
    await click("Save profile");
    await page.waitForFunction(() => d.self);
    await page.context().clearCookies({ name: "unsolved_access" });
    await page.reload();
    await page.waitForSelector("#feedback:enabled");
    assert(await page.evaluate(() => !!d.self), "new member stays signed in");
    console.log(
      "OTP, community, delete authorization, cancellation and persistence passed",
    );
  } finally {
    await browser?.close();
    server.kill();
    mock.close();
  }
});
