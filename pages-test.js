const { launch } = require("./test-browser"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:3001";
// Demo sign-in: "Sign in" opens the sample-member chooser; pick the first member.
async function signIn(page) {
  await page
    .locator("#account")
    .getByRole("button", { name: "Sign in" })
    .click();
  await page.locator("dialog button.cat").first().click();
  await page.waitForSelector("body[data-self]");
  await page.waitForSelector("dialog", { state: "hidden" });
}
(async () => {
  const b = await launch();
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(6000);
    page.on("pageerror", (e) => {
      throw e;
    });

    // Admin dashboard: the owner sees numbers, a signed-out visitor is asked to sign in, and the route is noindex.
    const adm = await page.goto(base + "/admin");
    assert.equal(adm.status(), 200);
    assert.match(await page.locator('meta[name=robots]').getAttribute("content"), /noindex/);
    await page.waitForSelector("#account-body");
    assert.match(await page.innerText("#account-body"), /Sign in/);
    await signIn(page);
    await page.goto(base + "/admin");
    await page.waitForSelector(".admin .ad-card");
    const adminText = await page.innerText("#account-body");
    for (const label of ["Members", "Problems", "Solved", "Comments", "Active this week", "Most faced problems", "Latest feedback"])
      assert(adminText.includes(label), "admin shows " + label);
    assert((await page.locator(".ad-chart rect").count()) > 0, "chart has bars");
    assert.equal(await page.locator('#sidebar a[href="/admin"]').count() > 0, true, "admin link in the sidebar");
    // leave the page signed out for the checks below
    await page.evaluate(() => sessionStorage.clear());
    await page.context().clearCookies();
    await page.goto(base + "/");
    // a regular member never sees the Admin link, and /admin tells them it is not available
    await page.waitForSelector("#list .fp-bar");
    await page.locator("#account").getByRole("button", { name: "Sign in" }).click();
    await page.locator("dialog button.cat").nth(1).click();
    await page.waitForSelector("body[data-self]");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('#sidebar a[href="/admin"]').count(), 0, "no Admin link for a regular member");
    await page.goto(base + "/admin");
    await page.waitForSelector("#account-body");
    await page.waitForFunction(() => document.querySelector("#account-body")?.textContent.includes("Not available"));
    assert.equal(await page.locator(".ad-card").count(), 0, "no numbers for a regular member");
    await page.evaluate(() => sessionStorage.clear());
    await page.context().clearCookies();
    await page.goto(base + "/");
    // Task 1: every account route is a real, noindex page that asks signed-out visitors to sign in.
    let res = await page.goto(base + "/my-problems");
    assert.equal(res.status(), 200);
    await page.waitForSelector('#account-page[data-view="my-problems"]');
    await page.waitForFunction(() =>
      document.querySelector("#account-body")?.textContent.includes("Sign in"),
    );
    assert.match(
      await page.getAttribute('meta[name="robots"]', "content"),
      /noindex/,
    );
    res = await page.goto(base + "/members/someone");
    assert.equal(res.status(), 200);
    await page.waitForSelector('#account-page[data-view="member"]');

    // Task 2: the sidebar entries are real links, and the current page is marked.
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    await signIn(page);
    for (const href of [
      "/profile",
      "/my-problems",
      "/discussions",
      "/saved",
      "/badges",
      "/settings",
    ])
      assert.equal(
        await page.locator('#sidebar a.rail-link[href="' + href + '"]').count(),
        1,
        href,
      );
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#sidebar a.rail-link");
    assert.equal(
      await page.getAttribute(
        '#sidebar a[href="/my-problems"]',
        "aria-current",
      ),
      "page",
    );
    assert.equal(
      await page.getAttribute('#sidebar a[href="/profile"]', "aria-current"),
      null,
    );

    // Task 3: form-style views render as pages, not dialogs.
    await page.goto(base + "/settings");
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("Appearance"),
    );
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page
      .locator("#account-body select")
      .first()
      .selectOption({ label: "Dark" });
    await page.locator("#account-body button.primary").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark",
    );
    await page.goto(base + "/badges");
    await page.waitForSelector("#account-body h1");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.match(await page.innerText("#account-body"), /Badges/);
    // Following and followers are pop-ups; there are no separate pages for them.
    await page.goto(base + "/profile");
    for (const name of ["Following", "Followers"]) {
      await page.locator(`#account-body button[aria-label=${name}]`).click();
      await page.getByRole("heading", { name }).waitFor();
      assert.equal(await page.locator("dialog[open] [name=handle]").count(), 0);
      await page.keyboard.press("Escape");
    }
    assert.equal((await page.request.get(base + "/following")).status(), 404);
    // One search finds similar problems and people together, from any page.
    await page.fill("#query", "medicine pharmacy");
    await page.press("#query", "Enter");
    await page.waitForURL("**/?q=medicine+pharmacy");
    await page.waitForSelector("#list .fp-bar");
    assert.match(await page.locator("#list .fp").first().innerText(), /pharmacy/i);
    await page.fill("#query", "maya");
    await page.waitForSelector("#profile-results .member-hit");
    assert.match(await page.innerText("#profile-results"), /Maya Chen/);
    await page.click("#clearSearch");
    assert.equal(new URL(page.url()).search, "");

    // Task 4: My problems is an X-style timeline with tabs.
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    await page.click("#composer-more");
    await page.fill("dialog [name=title]", "Pages timeline check");
    await page.fill(
      "dialog [name=body]",
      "A problem posted to test the My problems page.",
    );
    await page.selectOption("dialog [name=category]", { index: 1 });
    await page.click("dialog button.primary");
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#account-body article");
    assert.match(await page.innerText("#account-body"), /Pages timeline check/);
    assert.equal(await page.getByText("Show more").count(), 0);
    await page.getByRole("tab", { name: "Drafts" }).click();
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("No drafts yet."),
    );
    await page.goto(base + "/my-problems?tab=drafts");
    await page.waitForSelector(
      '#account-body [role=tab][aria-selected="true"]',
    );
    assert.equal(
      await page.innerText('#account-body [role=tab][aria-selected="true"]'),
      "Drafts",
    );

    // Task 5: Discussions shows each problem with the member's replies.
    await page.goto(base + "/discussions");
    await page.waitForSelector("#account-body");
    assert.doesNotMatch(await page.innerText("#account-body"), /undefined/);
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    await page.locator("#list h2 a").first().click();
    await page.fill("#list .thread textarea", "Pages test comment");
    await page.click("#list .thread button.primary");
    await page
      .locator("#list .cm", { hasText: "Pages test comment" })
      .waitFor();
    await page.goto(base + "/discussions");
    await page.waitForSelector("#account-body article");
    assert.match(await page.innerText("#account-body"), /Pages test comment/);
    assert.equal(
      (await page.getByRole("link", { name: "Open full discussion" }).count()) +
        (await page
          .getByRole("button", { name: "Open full discussion" })
          .count()) >
        0,
      true,
    );

    // Task 6: profile and member pages.
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    await page.click("#composer-more");
    await page.fill("dialog [name=title]", "Anonymous pages check");
    await page.fill(
      "dialog [name=body]",
      "An anonymous problem that must stay off the public profile.",
    );
    await page.selectOption("dialog [name=category]", { index: 1 });
    await page.check("dialog [name=anon]");
    await page.click("dialog button.primary");
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.goto(base + "/profile");
    await page.waitForSelector("#account-body h1");
    const me = await page.evaluate(() => ({
      name: d.self.name,
      handle: d.self.handle,
    }));
    const profileText = await page.innerText("#account-body");
    assert(
      profileText.includes(me.name) && profileText.includes("@" + me.handle),
    );
    assert.doesNotMatch(profileText, /Anonymous pages check|undefined/);
    assert.match(
      await page.innerText("#account-body [aria-label=Following]"),
      /^\S+\s*Following/,
    );
    await page.click("#account-body [aria-label=Followers]");
    await page.getByRole("heading", { name: "Followers" }).waitFor();
    await page.keyboard.press("Escape");
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#account-body article");
    assert.match(
      await page.innerText("#account-body"),
      /Anonymous pages check/,
    );
    await page.goto(base + "/members/" + me.handle);
    await page.waitForURL("**/profile");
    await page.goto(base + "/members/does_not_exist_1");
    await page.waitForFunction(() =>
      document
        .querySelector("#account-body")
        ?.textContent.includes("Member not found."),
    );
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    const other = await page.evaluate(
      () => d.posts.find((p) => p.person && p.person.i !== d.me).person,
    );
    await page
      .locator("#list button.person", { hasText: other.name })
      .first()
      .click();
    await page.waitForURL("**/members/" + other.handle);
    await page.waitForSelector("#account-body h1");
    const memberText = await page.innerText("#account-body");
    assert(memberText.includes(other.name));
    assert.doesNotMatch(memberText, /Followers|undefined/);
    assert.equal(
      await page.locator("#account-body [aria-label=Followers]").count(),
      0,
    );

    // Task 7: no horizontal scroll on any private page, signed-out sign-in returns to the same page, and a missing follower list is handled.
    for (const route of [
      "/profile",
      "/my-problems",
      "/discussions",
      "/saved",
      "/badges",
      "/settings",
    ])
      for (const w of [320, 375, 390, 768, 980, 1024, 1440]) {
        await page.setViewportSize({ width: w, height: 900 });
        await page.goto(base + route);
        await page.waitForSelector("#account-body h1, #account-body h2");
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          route + " at " + w,
        );
      }
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(base + "/profile");
    await page.waitForSelector("#account-body h1");
    await page.evaluate(() => {
      d.self.followers = undefined;
      draw();
    });
    assert.match(await page.innerText("#account-body [aria-label=Followers]"), /—/);
    await page.click("#account-body [aria-label=Followers]");
    assert.match(await page.innerText("#panel"), /Follower list unavailable\./);
    await page.keyboard.press("Escape");
    const anon = await (
      await b.newContext({ viewport: { width: 1440, height: 960 } })
    ).newPage();
    anon.setDefaultTimeout(6000);
    await anon.goto(base + "/discussions");
    await anon.waitForFunction(() =>
      document.querySelector("#account-body")?.textContent.includes("Sign in"),
    );
    await anon.locator("#account-body button", { hasText: "Sign in" }).click();
    await anon.locator("dialog button.cat").first().click();
    await anon.waitForFunction(
      () =>
        document.querySelector("#account-body h1")?.textContent ===
        "Discussions",
    );
    assert.equal(new URL(anon.url()).pathname, "/discussions");

    // Badges Task 1: model and artwork.
    await page.goto(base + "/badges");
    await page.waitForSelector("#account-body");
    const model = await page.evaluate(() => badgeModel());
    assert(model.length >= 1);
    for (const k of ["name", "tier", "unit", "icon"])
      assert.equal(typeof model[0][k], "string", k);
    assert.equal(typeof model[0].threshold, "number");
    const art = await page.evaluate(() => badgeSvg(badgeModel()[0]));
    assert(
      art.includes("bdg-art") &&
        art.includes(">" + model[0].threshold + "<") &&
        art.includes(model[0].unit),
    );
    const tiers = await page.evaluate(() => {
      const saved = d.milestones;
      d.milestones = [
        { name: "A", threshold: 1, category: "contributor" },
        { name: "B", threshold: 3, category: "contributor" },
        { name: "C", threshold: 5, category: "mystery" },
        { name: "S", threshold: 1, category: "special" },
      ];
      const m = badgeModel();
      d.milestones = saved;
      return m.map((b) => b.name + ":" + b.tier + ":" + b.unit);
    });
    assert.deepEqual(tiers, [
      "A:bronze:PROBLEMS",
      "B:silver:PROBLEMS",
      "C:bronze:FACED IT",
      "S:obs:SPECIAL",
    ]);

    // Badges Task 2: minimal Badges page and detail sheet.
    await page.goto(base + "/badges");
    await page.waitForSelector("#account-body .bdg-slot");
    assert.equal(await page.innerText("#account-body h1"), "Badges");
    assert.doesNotMatch(await page.innerText("#account-body"), /undefined/);
    assert.match(await page.innerText("#account-body"), /Next up/);
    await page.locator("#account-body .bdg-slot").first().click();
    await page.waitForSelector("dialog[open] .bdg-art");
    assert.match(await page.innerText("dialog"), /Post 1 public problem/);
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      d.self.badges = d.milestones
        ? d.milestones.map((m) => m.name)
        : ["First Step"];
      draw();
    });
    assert.equal(await page.getByText("Next up").count(), 0);
    assert.doesNotMatch(await page.innerText("#account-body"), /undefined/);
    await page.evaluate(() => {
      d.self.badges = [];
      draw();
    });

    // Badges Task 3: member pages show badge artwork.
    const chips = await page.evaluate(() => [
      badgeChips(["First Step"]),
      badgeChips(["Nope"]),
    ]);
    assert(chips[0].includes("bdg-art") && !chips[0].includes("bdg-locked"));
    assert(chips[1].includes("Nope") && !chips[1].includes("undefined"));

    // Badges Task 4: award celebration.
    await page.goto(base + "/badges");
    await page.waitForSelector("#account-body .bdg-slot");
    const key = await page.evaluate(() => "unsolved-badges:" + d.me);
    await page.evaluate((k) => {
      localStorage.removeItem(k);
      draw();
    }, key);
    assert.equal(await page.locator(".bdg-celebrate").count(), 0);
    assert.notEqual(
      await page.evaluate((k) => localStorage.getItem(k), key),
      null,
    );
    await page.evaluate(() => {
      d.milestones = [
        ...(d.milestones || [
          { name: "First Step", threshold: 1, category: "contributor" },
        ]),
        { name: "Test Award", threshold: 5, category: "community" },
        { name: "Second Award", threshold: 9, category: "community" },
      ];
      d.self.badges = [...(d.self.badges || []), "Test Award", "Second Award"];
      draw();
    });
    await page.waitForSelector(".bdg-celebrate");
    assert.equal(await page.locator(".bdg-celebrate").count(), 1);
    assert.match(await page.innerText(".bdg-celebrate"), /Test Award/);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() =>
      document
        .querySelector(".bdg-celebrate")
        ?.textContent.includes("Second Award"),
    );
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.waitForFunction(() => !document.querySelector(".bdg-celebrate"));
    const stored = await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      key,
    );
    assert(stored.includes("Test Award") && stored.includes("Second Award"));
    await page.evaluate(() => draw());
    assert.equal(await page.locator(".bdg-celebrate").count(), 0);

    // Audit: form-style pages are styled like the old pop-ups (labels stacked, controls full height, aligned with other pages).
    await page.goto(base + "/settings");
    await page.waitForSelector("#account-body select");
    const box = await page.evaluate(() => {
      const s = document.querySelector("#account-body select"),
        h = document.querySelector("#account-body h2").getBoundingClientRect(),
        c = document.querySelector("#account-body").getBoundingClientRect();
      return { // In the page's own pixels: computers show everything 10% smaller.
        selectHeight: s.offsetHeight, titleGap: Math.abs(h.left - c.left) };
    });
    assert(box.selectHeight >= 40, "select height " + box.selectHeight);
    assert(box.titleGap < 4, "title offset " + box.titleGap);

    // The menu opens right under its field, and is as wide.
    await page.locator("#account-body select").first().click();
    await page.waitForSelector(".menu");
    const menuGap = await page.evaluate(() => {
      const [f, m] = ["#account-body select", ".menu"].map((q) => document.querySelector(q).getBoundingClientRect());
      return [m.left - f.left, m.right - f.right, m.top - f.bottom - 5].map(Math.abs);
    });
    assert(menuGap.every((n) => n < 2), "menu under its field " + menuGap);
    await page.keyboard.press("Escape");

    // Sidebar: full or a strip of icons beside the page, as it was left.
    const railState = () =>
      page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return {
          rail: r("#sidebar"),
          // In the page's own pixels: computers show everything 10% smaller.
          strip: document.querySelector("#sidebar").offsetWidth,
          tall: innerHeight,
          main: r("main"),
          expanded: document.querySelector("#rail-toggle").getAttribute("aria-expanded"),
          fits: document.documentElement.scrollWidth <= innerWidth,
        };
      });
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(base + "/");
      await page.evaluate(() => localStorage.removeItem("unsolved-rail"));
      await page.reload();
      await page.waitForSelector("#list .fp-bar");
      const open = await railState();
      assert.equal(open.expanded, "true", "open by default at " + width);
      assert.equal(open.main.left, open.rail.right, "page sits beside it");
      assert(open.fits, "no sideways scroll at " + width);
      await page.click("#rail-toggle");
      const strip = await railState();
      assert.equal(strip.expanded, "false");
      assert.equal(strip.strip, 76, "a strip of icons");
      assert.equal(strip.main.left, strip.rail.right);
      assert(Math.abs(strip.rail.bottom - strip.tall) < 1, "down to the bottom of the screen");
      assert.equal(strip.main.top, open.main.top, "page does not move down");
      assert.equal(await page.getByRole("link", { name: "Saved" }).first().getAttribute("href"), "/saved");
      await page.mouse.wheel(0, 900);
      await page.waitForFunction(() => scrollY > 500);
      assert.equal((await railState()).rail.top, strip.rail.top, "sidebar stays put");
      await page.goto(base + "/about");
      await page.waitForSelector("#rail-toggle[aria-expanded=false]");
      await page.click("#rail-toggle");
    }
    // On a phone it slides over the whole page, the top bar included.
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(base + "/profile");
    await page.waitForSelector(".profile-head");
    const phone = await railState();
    assert.equal(phone.expanded, "false");
    assert.equal(phone.rail.width, 0);
    await page.click("#rail-toggle");
    const over = await railState();
    assert.equal(over.main.top, phone.main.top, "phone page does not move");
    assert.equal(over.main.left, phone.main.left);
    assert.deepEqual([over.rail.top, over.rail.height], [0, 800], "full height");
    assert(over.rail.width > 200 && over.rail.width < 390 && over.fits);
    await page.mouse.click(380, 400);
    assert.equal((await railState()).expanded, "false", "tap outside closes");
    await page.click("#rail-toggle");
    await page.keyboard.press("Escape");
    assert.equal((await railState()).expanded, "false", "Escape closes");
    await page.click("#rail-toggle");
    for (const name of ["Home", "How it works", "About"])
      assert.equal(await page.locator("#sidebar").getByRole("link", { name, exact: true }).isVisible(), true, name);
    assert.equal(await page.locator("#sidebar").getByRole("button", { name: /^(Dark|Light) mode$/ }).count(), 1);
    assert.equal((await page.locator("#sidebar .rail-link").last().innerText()).trim(), "Sign out");
    await page.getByRole("button", { name: "Close menu" }).last().click();
    assert.equal((await railState()).expanded, "false", "the X closes");
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#account-body .tabs");
    assert.equal(
      await page.locator("#account-body > .row .primary").isVisible(),
      false,
    );
    await page.setViewportSize({ width: 1440, height: 960 });

    // Polish: Show more survives re-renders, Discussions order by latest comment, tap target and placeholder.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(base + "/my-problems");
    await page.waitForSelector("#account-body .tabs");
    await page.evaluate(() => {
      const base = d.posts.find((p) => p.owner && !p.draft) || d.posts[0];
      for (let i = 0; i < 25; i++)
        d.posts.push({
          ...base,
          id: "fake-" + i,
          owner: true,
          draft: false,
          anon: false,
          time: Date.now() - i * 1000,
          comments: [],
        });
      renderAccountPage();
    });
    assert.equal(await page.locator("#account-body article").count(), 10);
    await page.getByText("Show more").click();
    assert.equal(await page.locator("#account-body article").count(), 20);
    await page.evaluate(() => draw());
    assert.equal(
      await page.locator("#account-body article").count(),
      20,
      "Show more kept after redraw",
    );
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    const threadOrder = await page.evaluate(async () => {
      const [a, b] = d.posts
        .filter((p) => !p.draft)
        .slice(0, 2)
        .map((p) => p.id);
      const top = () => threads()[0].id;
      await api({ op: "comment", id: a, text: "first on a" });
      await new Promise((r) => setTimeout(r, 15));
      await api({ op: "comment", id: b, text: "then on b" });
      const afterB = top();
      await new Promise((r) => setTimeout(r, 15));
      await api({ op: "comment", id: a, text: "again on a" });
      return { a, b, afterB, afterA: top() };
    });
    assert.equal(threadOrder.afterB, threadOrder.b, "latest comment first (b)");
    assert.equal(threadOrder.afterA, threadOrder.a, "latest comment first (a)");
    for (const w of [390, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(base + "/");
      await page.waitForSelector("#query");
      const r = await page.evaluate(() => {
        const q = document.querySelector("#query"),
          cs = getComputedStyle(q),
          ctx = document.createElement("canvas").getContext("2d");
        ctx.font = cs.fontSize + " " + cs.fontFamily;
        const need = ctx.measureText(q.placeholder).width,
          have =
            q.clientWidth -
            parseFloat(cs.paddingLeft) -
            parseFloat(cs.paddingRight);
        return {
          need,
          have,
          logo: document.querySelector("header .brand").offsetHeight,
        };
      });
      assert(
        r.need <= r.have,
        "placeholder fits at " + w + ": " + JSON.stringify(r),
      );
      assert(r.logo >= 40, "logo tap height at " + w + ": " + r.logo);
    }
    await page.setViewportSize({ width: 1440, height: 960 });
    // Solving: a member says "I solved this", everyone can see who, and the poster is told.
    const open = async (member) => {
      const p = await (
        await b.newContext({ viewport: { width: 1440, height: 960 } })
      ).newPage();
      p.setDefaultTimeout(6000);
      await p.goto(base + "/");
      await p.waitForSelector("#list .fp-bar");
      if (member !== undefined) {
        await p
          .locator("#account")
          .getByRole("button", { name: "Sign in" })
          .click();
        await p.locator("dialog button.cat").nth(member).click();
        await p.waitForSelector("body[data-self]");
        await p.keyboard.press("Escape");
      }
      return p;
    };
    const poster = await open(0),
      solver = await open(1);
    const pid = await poster.evaluate(async () => {
      await api({
        op: "post",
        title: "Who solved this check",
        body: "A problem used to test solver credit.",
        category: "Technology",
      });
      return d.posts.find((p) => p.title === "Who solved this check").id;
    });
    await solver.goto(base + "/problems/" + pid);
    await solver
      .locator("dialog")
      .getByRole("button", { name: "I solved this" })
      .click();
    await solver.locator("dialog button", { hasText: "Solved by" }).waitFor();
    await solver
      .locator("dialog")
      .getByRole("button", { name: "I face this too" })
      .click();
    await solver.locator("dialog button", { hasText: "Faced by" }).waitFor();
    const solverName = await solver.evaluate(() => d.self.name);
    await solver.goto(base + "/my-problems?tab=solved");
    await solver.waitForSelector("#account-body article");
    assert.match(
      await solver.innerText("#account-body"),
      /Who solved this check/,
    );
    const visitor = await open();
    await visitor.goto(base + "/problems/" + pid);
    for (const who of ["Solved by", "Faced by"]) {
      await visitor.locator("dialog button", { hasText: who }).click();
      await visitor.waitForFunction(
        (n) => document.querySelector("dialog")?.textContent.includes(n),
        solverName,
      );
      await visitor.goto(base + "/problems/" + pid);
    }
    await poster.goto(base + "/my-problems");
    await poster.waitForSelector("#account-body article");
    assert(
      (await poster.innerText("#account-body")).includes(
        "Solved by " + solverName,
      ),
      "the poster sees the solver under My problems",
    );
    assert(
      await poster.evaluate(
        (n) => d.self.notes.some((x) => x.text.includes(n + " solved")),
        solverName,
      ),
      "the poster is notified",
    );
    // Notifications arrive while the page is open, and the bell keeps them.
    const as = async (index, options) => {
      const q = await (await b.newContext(options)).newPage();
      q.setDefaultTimeout(6000);
      await q.goto(base + "/");
      await q.waitForSelector("#list .fp-bar");
      await q.evaluate((i) => enter({ index: i }), index);
      await q.waitForSelector("body[data-self]");
      return q;
    };
    const owner = await as(3),
      fan = await as(4);
    await owner.evaluate(() =>
      api({ op: "post", title: "Notify check", body: "Body", category: "Technology" }),
    );
    await fan.evaluate(async () => {
      await api({});
      const p = d.posts.find((x) => x.title === "Notify check");
      await api({ op: "member", id: 3, action: "follow" });
      await api({ op: "react", id: p.id, kind: "face" });
      await api({ op: "react", id: p.id, kind: "interest" });
    });
    await owner.evaluate(() => checkNotices());
    await owner.waitForSelector(".note-pop");
    const pops = await owner.innerText("#note-tray");
    for (const t of ["Sarah Lee started following you", "Sarah Lee faces this too", "Sarah Lee wants to solve your problem", "Notify check"])
      assert(pops.includes(t), "pop-up: " + t);
    assert.match(await owner.innerText("#account .bell"), /•/);
    await owner.evaluate(() => checkNotices());
    assert.equal(await owner.locator(".note-pop").count(), 3, "each one pops up once");
    await owner.locator(".note-go", { hasText: "started following" }).click();
    await owner.waitForURL(/\/members\/sarahlee$/);
    await owner.waitForSelector(".profile-head");
    assert.equal(await owner.locator(".note-pop").count(), 0, "not repeated on the next page");
    await fan.evaluate(() => {
      const p = d.posts.find((x) => x.title === "Notify check");
      return api({ op: "comment", id: p.id, text: "Fresh comment" });
    });
    await owner.goto(base + "/");
    await owner.locator(".note-go", { hasText: "commented on your problem" }).click();
    await owner.waitForFunction(() => document.querySelector("dialog[open]")?.textContent.includes("Fresh comment"));
    await owner.evaluate(async () => {
      const p = d.posts.find((x) => x.title === "Notify check");
      await api({ op: "comment", id: p.id, text: "Reply", parent: p.comments[0].id });
    });
    await owner.keyboard.press("Escape");
    await fan.evaluate(() => checkNotices());
    assert.match(await fan.innerText("#note-tray"), /Daniel Park replied to your comment/);
    await owner.locator("#account .bell").click();
    await owner.waitForSelector("dialog .note");
    assert.equal(await owner.locator("dialog .note").count(), 4);
    await owner.waitForFunction(() => !document.querySelector("#account .bell").textContent.includes("•"));
    await owner.keyboard.press("Escape");
    // Pop-ups can be switched off; the bell still shows the dot.
    await owner.evaluate(() => localStorage.setItem("account:" + d.me, '{"popups":false}'));
    await fan.evaluate(() => {
      const p = d.posts.find((x) => x.title === "Notify check");
      return api({ op: "solve", id: p.id });
    });
    await owner.evaluate(() => checkNotices());
    assert.equal(await owner.locator(".note-pop").count(), 0);
    assert.match(await owner.innerText("#account .bell"), /•/);
    // Social icons: the owner sees both, everyone else only what is visible to them.
    await owner.evaluate(() =>
      api({ op: "profile", name: d.self.name, handle: d.self.handle, X: "danpark", Xlevel: 0, LinkedIn: "daniel-park", LinkedInlevel: 1 }),
    );
    await owner.goto(base + "/profile");
    await owner.waitForSelector(".name-row .soc");
    assert.deepEqual(
      await owner.locator(".name-row .soc").evaluateAll((l) => l.map((x) => [x.href, x.classList.contains("off"), x.target])),
      [
        ["https://www.linkedin.com/in/daniel-park", false, "_blank"],
        ["https://x.com/danpark", true, "_blank"],
      ],
    );
    await fan.goto(base + "/members/danielpark");
    await fan.waitForSelector(".name-row .soc");
    assert.deepEqual(
      await fan.locator(".soc").evaluateAll((l) => l.map((x) => x.href)),
      ["https://www.linkedin.com/in/daniel-park"],
      "a hidden link is never shown to others",
    );
    assert(!(await fan.evaluate(() => JSON.stringify(d))).includes("danpark"), "nor sent to them");
    // Problems a tool could solve lead the default list and the featured cards.
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    const toolOrder = await page.evaluate(() =>
      [...document.querySelectorAll("#list article[data-id]")].map((a) =>
        Number(post(a.dataset.id).tool),
      ),
    );
    assert.equal(toolOrder[0], 1, "a tool problem is first");
    assert.deepEqual(toolOrder, [...toolOrder].sort((a, b) => b - a), "tools first");
    // Layout: header buttons clear the divider, and empty filter choices are named.
    await page.goto(base + "/profile");
    await page.waitForSelector(".profile-head .row");
    assert(
      (await page.evaluate(
        () =>
          (document.querySelector(".profile-head").getBoundingClientRect().bottom -
            document.querySelector(".profile-head button").getBoundingClientRect().bottom) /
          getComputedStyle(document.documentElement).getPropertyValue("--z"),
      )) >= 16,
      "Edit profile clears the line",
    );
    await page.goto(base + "/");
    await page.waitForSelector("#list .fp-bar");
    await page.click("#filterBtn");
    assert.equal(
      await page.locator("dialog select[name=state] option").first().innerText(),
      "Any",
    );
    // Scrolling never puts page content over the navbar, and missing pages keep the site's look.
    await page.setViewportSize({ width: 1366, height: 420 });
    await page.goto(base + "/profile");
    await page.waitForSelector(".profile-head .row");
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.querySelector(".profile-head")).position,
      ),
      "static",
      "Profile card scrolls with the page",
    );
    await page.goto(base + "/nothing-here");
    assert.equal(await page.locator("h1").innerText(), "Page not found");
    // The sidebar is there before the page scripts run, and it shows no scroll bar.
    await page.setViewportSize({ width: 1440, height: 500 });
    await page.goto(base + "/profile");
    await page.waitForSelector("#sidebar .rail-link");
    assert.equal(
      await page.evaluate(
        () =>
          getComputedStyle(document.querySelector("#sidebar")).scrollbarWidth,
      ),
      "none",
    );
    await page.route(/\/(app|account|pages|badges|feed|discovery|solvedbox)\.js/, (r) => r.abort());
    await page.goto(base + "/settings");
    assert.equal(
      await page
        .locator('#sidebar .rail-link[aria-current="page"]')
        .innerText(),
      "Settings",
      "Sidebar is restored without the app scripts",
    );
    await page.unroute(/\/(app|account|pages|badges|feed|discovery|solvedbox)\.js/);
    console.log("pages-test passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
