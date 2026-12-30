const { notifyIndexNow } = require("./indexnow");
const isTool = require("./lib/tool");
const solvedbox = require("./lib/products");
const { url, apikey } = require("./auth").config;
const kinds = {
  face: "face_this_too",
  urgent: "needs_attention",
  interest: "want_to_solve",
};
const privacy = ["hidden", "public", "logged_in"];
const fields = { LinkedIn: "linkedin", X: "x" };
const states = {
  looking_for_solutions: "Looking for solutions",
  closed: "Solved",
};
const fail = (safe) => {
  throw Object.assign(new Error(safe), { safe });
};
const text = (s, n = 200) =>
  String(s || "")
    .trim()
    .slice(0, n);
const uuid = (s) =>
  typeof s === "string" &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s)
    ? s
    : fail("Invalid item.");
function headers(token) {
  return {
    apikey,
    "Content-Type": "application/json",
    ...(token ? { Authorization: "Bearer " + token } : {}),
  };
}
async function identity(token) {
  const r = await fetch(url + "/auth/v1/user", {
    headers: headers(token),
    signal: AbortSignal.timeout(12000),
  });
  if ([401, 403].includes(r.status)) return null;
  if (!r.ok) fail("Sign-in service unavailable. Please retry.");
  return r.json();
}
function rest(token) {
  return async function request(
    path,
    method = "GET",
    body,
    prefer = "return=minimal",
  ) {
    const r = await fetch(url + "/rest/v1/" + path, {
      method,
      headers: { ...headers(token), Prefer: prefer },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(18000),
      redirect: "error",
    });
    if (!r.ok) {
      const issue = await r.json().catch(() => ({}));
      console.warn(
        "Supabase",
        path.split("?")[0],
        method,
        r.status,
        issue.code,
      );
      if (
        r.status === 409 &&
        method === "PATCH" &&
        path.startsWith("profiles?")
      )
        fail("That username is taken. Try another.");
      if (r.status === 409)
        fail(
          "This item already exists. Refresh the page to see the latest changes.",
        );
      if (r.status === 401) fail("Please sign in again.");
      if (r.status === 403) fail("You do not have permission to do that.");
      fail(
        method === "GET"
          ? "Could not load community data. Please refresh."
          : "The change could not be saved. Check your input and try again.",
      );
    }
    const raw = await r.text();
    return raw ? JSON.parse(raw) : [];
  };
}
function contacts(rows) {
  const out = {};
  for (const [label, type] of Object.entries(fields)) {
    const c = rows.find((x) => x.contact_type === type);
    if (c)
      out[label] = {
        value: c.contact_value,
        level: Math.max(0, privacy.indexOf(c.visibility)),
      };
  }
  return out;
}
const note = (n) => ({
  nid: n.id,
  id: n.problem_id,
  type: n.notification_type,
  text: n.message,
  unread: !n.is_read,
  time: Date.parse(n.created_at) || 0,
});
async function write(db, a, me) {
  if (!me) fail("Please sign in again to continue.");
  const user = { user_id: me };
  switch (a.op) {
    case "post": {
      const [category] = await db(
        "categories?select=id&name=eq." + encodeURIComponent(a.category),
      );
      if (!category || !text(a.title) || !text(a.body))
        fail("Enter a title, description and category.");
      const row = {
        category_id: category.id,
        title: text(a.title),
        description: text(a.body, 6000),
        tags: [
          ...new Set(
            text(a.tags)
              .split(/[, #]+/)
              .filter(Boolean),
          ),
        ].slice(0, 5),
        status: Object.keys(states).find((k) => states[k] === a.status) || null,
        location: text(a.location),
        is_draft: !!a.draft,
      };
      if (!a.id)
        return db(
          "problems?select=id,is_draft",
          "POST",
          {
            ...row,
            author_id: me,
            is_anonymous: !!a.anon,
          },
          "return=representation",
        );
      return db(
        "problems?id=eq." + uuid(a.id) + "&select=id,is_draft",
        "PATCH",
        row,
        "return=representation",
      );
    }
    case "delete": {
      const removed = await db(
        "problems?id=eq." +
          uuid(a.id) +
          "&author_id=eq." +
          encodeURIComponent(me) +
          "&select=id,is_draft",
        "DELETE",
        undefined,
        "return=representation",
      );
      if (removed.length !== 1 || removed[0].id !== a.id)
        fail(
          "Nothing was deleted. This problem is unavailable or belongs to another account.",
        );
      return removed;
    }
    case "solve":
      if (a.remove)
        return db(
          "problem_solutions?user_id=eq." + me + "&problem_id=eq." + uuid(a.id),
          "DELETE",
        );
      return db("problem_solutions", "POST", {
        ...user,
        problem_id: uuid(a.id),
      });
    case "comment":
      return db("comments", "POST", {
        problem_id: uuid(a.id),
        author_id: me,
        content: text(a.text, 3000),
        parent_comment_id: a.parent ? uuid(a.parent) : null,
      });
    case "react": {
      let table = "problem_reactions",
        row = { ...user, problem_id: uuid(a.id) };
      if (a.kind === "save") table = "problem_bookmarks";
      else if (a.kind === "follow") table = "problem_followers";
      else if (Object.hasOwn(kinds, a.kind)) row.reaction_type = kinds[a.kind];
      else fail("Unknown reaction.");
      if (a.remove)
        return db(
          table +
            "?" +
            Object.entries(row)
              .map(([k, v]) => k + "=eq." + v)
              .join("&"),
          "DELETE",
        );
      return db(table, "POST", row);
    }
    case "member": {
      const id = uuid(a.id);
      if (id === me) fail("Choose another member.");
      if (a.action === "follow")
        return db("member_links", "POST", { recipient: id, kind: "follow" });
      if (a.action !== "remove") fail("Unknown action.");
      const rows = await db(
        "member_links?id=eq." +
          id +
          "&sender=eq." +
          me +
          "&kind=eq.follow&select=id",
        "DELETE",
        undefined,
        "return=representation",
      );
      if (rows.length !== 1) fail("You are no longer following this member.");
      return;
    }
    case "report":
      return db("reports", "POST", {
        reporter_id: me,
        ...(a.comment
          ? { comment_id: uuid(a.comment) }
          : { problem_id: uuid(a.id) }),
        reason: text(a.reason).toLowerCase().replaceAll(" ", "_"),
      });
    case "review":
      return db("reports?id=eq." + uuid(a.report), "PATCH", {
        status: a.remove ? "reviewed" : "dismissed",
      });
    case "read":
      return db(
        "notifications?user_id=eq." +
          me +
          "&is_read=eq.false" +
          (a.nid ? "&id=eq." + uuid(a.nid) : ""),
        "PATCH",
        { is_read: true },
      );
    case "profile": {
      if (!text(a.name)) fail("Display name is required.");
      const handle = text(a.handle, 80).toLowerCase();
      if (!/^[a-z0-9_]{3,25}$/.test(handle))
        fail("Use 3–25 letters, numbers or underscores for your username.");
      const extras = {};
      if (a.photo !== undefined) {
        if (
          a.photo !== null &&
          (typeof a.photo !== "string" ||
            a.photo.length > 16000 ||
            !/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(a.photo))
        )
          fail("Choose a smaller photo.");
        extras.avatar_jpeg = a.photo;
      }
      if (a.profession !== undefined)
        extras.profession = text(a.profession, 100);
      for (const k of ["X", "LinkedIn"]) {
        if (a[k] && !/^[a-zA-Z0-9_-]{1,100}$/.test(a[k]))
          fail("Enter a social username or profile URL.");
      }
      const edited = await db(
        "profiles?id=eq." + me + "&select=id",
        "PATCH",
        {
          username: handle,
          ...extras,
          display_name: text(a.name, 80),
          bio: text(a.bio),
        },
        "return=representation",
      );
      if (edited?.[0]?.id !== me) fail("Your profile could not be updated.");
      const merge = "resolution=merge-duplicates,return=minimal";
      await Promise.all(
        Object.entries(fields).map(([label, type]) => {
          const value = text(a[label], 500);
          if (!value)
            return db(
              "profile_contacts?user_id=eq." + me + "&contact_type=eq." + type,
              "DELETE",
            );
          return db(
            "profile_contacts?on_conflict=user_id,contact_type",
            "POST",
            {
              ...user,
              contact_type: type,
              contact_value: value,
              visibility: privacy[a[label + "level"]] || "hidden",
            },
            merge,
          );
        }),
      );
      return;
    }
    default:
      fail("Unknown action.");
  }
}
async function community(a, me, token) {
  if (solvedbox.ops.includes(a.op)) return solvedbox.products(a, me, token);
  const db = rest(token);
  if (a.op === "adminStats") {
    // Numbers for the owner's dashboard. The database function itself refuses anyone who is not an admin.
    if (!me) fail("Please sign in again to continue.");
    try {
      return { received: true, stats: await db("rpc/admin_stats", "POST", {}) };
    } catch {
      fail("Admin numbers are unavailable. Run admin.sql in Supabase and sign in as an admin.");
    }
  }
  if (a.op === "feedback") {
    if (!me) fail("Please sign in again to continue.");
    const message = text(a.message, 1500);
    if (!message || !["Suggestion", "Bug", "Other"].includes(a.kind))
      fail("Check your feedback and try again.");
    try {
      await db("app_feedback", "POST", { kind: a.kind, message });
    } catch {
      fail("Feedback is unavailable right now. Please try again later.");
    }
    return { received: true };
  }
  // A light check that open pages repeat, so it reads only the latest notifications.
  if (a.op === "notes")
    return {
      notes: me
        ? (
            await db(
              "notifications?user_id=eq." +
                me +
                "&order=created_at.desc,id&limit=30",
            )
          ).map(note)
        : null,
    };
  const details = async (id) => {
    const [info] = await db(
      "profiles?select=profession,avatar_jpeg&id=eq." + uuid(id),
    ).catch(() => []);
    return info
      ? { profession: info.profession || "", photo: info.avatar_jpeg || null }
      : null;
  };
  if (a.op === "searchMembers") {
    const q = text(a.q, 60)
      .replace(/^@/, "")
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .trim();
    if (!q) return { members: [] };
    const part = encodeURIComponent(q.replaceAll("_", "\\_"));
    const matches = await db(
      "profiles?select=id,display_name,username,bio&or=(display_name.ilike.*" +
        part +
        "*,username.ilike.*" +
        part +
        "*)&order=username&limit=12",
    );
    return {
      members: matches.map((x) => ({
        i: x.id,
        name: x.display_name,
        handle: x.username,
        bio: x.bio,
      })),
    };
  }
  if (a.op === "lookup") {
    if (!me) fail("Please sign in again to continue.");
    const handle = text(a.handle, 80).replace(/^@/, "");
    if (!handle) fail("Enter a username.");
    const [user] = await db(
      "profiles?select=id,display_name,username,bio&username=eq." +
        encodeURIComponent(handle),
    );
    if (!user || user.id === me)
      fail("No other member found with that username.");
    return {
      member: {
        i: user.id,
        name: user.display_name,
        handle: user.username,
        bio: user.bio,
      },
    };
  }
  if (a.op === "contacts")
    return {
      details: await details(a.id),
      visible: contacts(
        (
          await db("rpc/get_visible_contacts", "POST", {
            target_user_id: uuid(a.id),
          })
        ).filter(
          (c) =>
            c.visibility === "public" || (me && c.visibility === "logged_in"),
        ),
      ),
    };
  let changed;
  if (a.op && !["login", "onboard", "logout"].includes(a.op))
    changed = await write(db, a, me);
  const read = async (path) => {
    const rows = [];
    for (let offset = 0; ;) {
      const page = await db(
        path + (path.includes("?") ? "&" : "?") + "limit=500&offset=" + offset,
      );
      rows.push(...page);
      if (page.length < 500) return rows;
      offset += page.length;
    }
  };
  const [
    cats,
    posts,
    comments,
    counts,
    people,
    badges,
    awards,
    privateRows,
    admin,
    memberLinks,
    accountInfo,
    followers,
    solutions,
    faces,
  ] = await Promise.all([
    read("categories?order=name"),
    read("published_problems?order=created_at.desc,id"),
    read("published_comments?order=created_at,id"),
    read("problem_reaction_counts?order=problem_id"),
    read("profiles?select=id,display_name,username,bio&order=id"),
    read("badges?order=threshold"),
    read("user_badges?order=id"),
    me
      ? Promise.all(
          [
            "problems?author_id=eq." + me + "&order=id",
            "comments?select=id&author_id=eq." + me + "&order=id",
            "problem_reactions?order=id",
            "problem_bookmarks?order=id",
            "problem_followers?order=id",
            "notifications?order=created_at.desc,id",
            "profile_contacts?order=id",
          ].map(read),
        )
      : [],
    me ? db("rpc/is_admin", "POST", {}) : false,
    me
      ? read(
          "member_links?kind=eq.follow&sender=eq." +
            me +
            "&order=created_at.desc,id",
        ).catch(() => null)
      : null,
    me ? details(me) : null,
    me ? read("rpc/my_followers").catch(() => null) : null,
    // Both are public. They stay empty until solutions.sql has been run.
    read("problem_solutions?order=created_at,problem_id,user_id").catch(
      () => null,
    ),
    read("rpc/public_faces?order=problem_id,user_id").catch(() => []),
    notifyIndexNow(a.op, changed),
  ]);
  const [
    own = [],
    myComments = [],
    reactions = [],
    saved = [],
    followed = [],
    notes = [],
    channels = [],
  ] = privateRows;
  const users = new Map(
    people.map((x) => [
      x.id,
      {
        i: x.id,
        name: x.display_name,
        handle: x.username,
        bio: x.bio,
        contacts: {},
        badges: [],
      },
    ]),
  );
  const catalog = new Map(badges.map((b) => [b.id, b]));
  for (const row of awards)
    if (row.is_public)
      users.get(row.user_id)?.badges.push(catalog.get(row.badge_id)?.name);
  const self = me && users.get(me);
  if (me && !self) fail("Please sign in again to finish your profile.");
  const mine = new Set(own.map((x) => x.id)),
    replies = new Set(myComments.map((x) => x.id)),
    totals = new Map(counts.map((x) => [x.problem_id, x]));
  const categories = new Map(cats.map((c) => [c.id, c.name]));
  const feed = new Map(
    [...posts, ...own.filter((p) => p.is_draft)].map((p) => {
      const n = totals.get(p.id) || {};
      return [
        p.id,
        {
          id: p.id,
          starter:
            p.id.startsWith("ba5e1200-1eed-4a11-8820-") && p.is_anonymous,
          owner: mine.has(p.id),
          person: p.is_anonymous ? null : users.get(p.author_id),
          anon: p.is_anonymous,
          draft: !!p.is_draft,
          title: p.title,
          body: p.description,
          tags: p.tags || [],
          location: p.location,
          category: categories.get(p.category_id) || "Other",
          tool: isTool(p.id, categories.get(p.category_id)),
          score: 0,
          status: states[p.status] || "",
          time: Date.parse(p.created_at),
          comments: [],
          active: [],
          solved: false,
          solvers: [],
          faced: [],
          counts: {
            face: n.face_this_too || 0,
            urgent: n.needs_attention || 0,
            interest: n.want_to_solve || 0,
          },
        },
      ];
    }),
  );
  for (const [rows, list] of [
    [solutions || [], "solvers"],
    [faces, "faced"],
  ])
    for (const r of rows) {
      const post = feed.get(r.problem_id),
        who = users.get(r.user_id);
      if (!post) continue;
      if (who) post[list].push(who);
      if (list === "solvers" && r.user_id === me) post.solved = true;
    }
  for (const c of comments)
    feed.get(c.problem_id)?.comments.push({
      id: c.id,
      text: c.content,
      person:
        c.is_anonymous || (c.is_problem_author && feed.get(c.problem_id)?.anon)
          ? null
          : users.get(c.author_id),
      parent: c.parent_comment_id,
      time: Date.parse(c.created_at),
      mine: replies.has(c.id),
      author: c.is_problem_author,
    });
  for (const [rows, kind] of [
    [saved, "save"],
    [followed, "follow"],
    [reactions, null],
  ])
    for (const r of rows)
      feed
        .get(r.problem_id)
        ?.active.push(
          kind || Object.keys(kinds).find((k) => kinds[k] === r.reaction_type),
        );
  const reports =
    admin === true
      ? (await read("reports?status=eq.pending&order=id")).map((r) => ({
          id: r.id,
          reason: r.reason,
          post:
            r.problem_id ||
            comments.find((c) => c.id === r.comment_id)?.problem_id,
        }))
      : [];
  return {
    demo: false,
    milestones: badges.map(({ name, category, threshold }) => ({
      name,
      category,
      threshold,
    })),
    me,
    solving: !!solutions,
    // The Solvedbox link shows for everyone once it is open, and for the admin while it is being tested.
    solvedbox: solvedbox.mode === "live" || (solvedbox.mode === "test" && admin === true),
    categories: [...categories.values()],
    posts: [...feed.values()],
    network: memberLinks
      ?.map((r) => ({
        id: r.id,
        person: users.get(r.recipient),
      }))
      .filter((r) => r.person),
    reports,
    admin: admin === true,
    self: self && {
      ...self,
      ...accountInfo,
      extended: !!accountInfo,
      followers: followers?.map((f) => users.get(f.member_id)).filter(Boolean),
      contacts: contacts(channels),
      badges: awards
        .filter((r) => r.user_id === me)
        .map((r) => catalog.get(r.badge_id)?.name)
        .filter(Boolean),
      notes: notes.map((n) => ({
        ...note(n),
        title: feed.get(n.problem_id)?.title,
        handle: users.get(n.actor_id)?.handle,
      })),
    },
  };
}
module.exports = { identity, community, write };
