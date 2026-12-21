const { notifyIndexNow } = require("./indexnow");
const { url, apikey } = require("./auth").config;
const kinds = {
  face: "face_this_too",
  urgent: "needs_attention",
  interest: "want_to_solve",
};
const privacy = ["hidden", "public", "logged_in", "connections_only"];
const fields = { LinkedIn: "linkedin", X: "x", Email: "email" };
const states = {
  looking_for_solutions: "Looking for solutions",
  closed: "Closed",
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
  return (await r.json()).id;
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
        level: privacy.indexOf(c.visibility),
      };
  }
  return out;
}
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
      if (["follow", "connect"].includes(a.action))
        return db("member_links", "POST", { recipient: id, kind: a.action });
      const path = "member_links?id=eq." + id + "&select=id";
      const rows =
        a.action === "remove"
          ? await db(path, "DELETE", undefined, "return=representation")
          : ["accepted", "declined"].includes(a.action)
            ? await db(
                path +
                  "&recipient=eq." +
                  me +
                  "&kind=eq.connect&status=eq.pending",
                "PATCH",
                { status: a.action },
                "return=representation",
              )
            : [];
      if (rows.length !== 1) fail("This request is no longer available.");
      return;
    }
    case "request":
      if (uuid(a.id).startsWith("ba5e1200-1eed-4a11-8820-"))
        fail("This prompt has no author. Join the discussion instead.");
      return db("connection_requests", "POST", {
        sender_id: me,
        problem_id: uuid(a.id),
      });
    case "decide":
      return db(
        "connection_requests?id=eq." + uuid(a.request) + "&status=eq.pending",
        "PATCH",
        { status: a.accept ? "accepted" : "declined" },
      );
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
        "notifications?user_id=eq." + me + "&is_read=eq.false",
        "PATCH",
        { is_read: true },
      );
    case "profile": {
      if (!text(a.name)) fail("Display name is required.");
      await db("profiles?id=eq." + me, "PATCH", {
        display_name: text(a.name, 80),
        bio: text(a.bio),
      });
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
      return db(
        "notification_preferences",
        "POST",
        {
          ...user,
          email_solution_request: !!a.incoming,
          email_connection_accepted: !!a.accepted,
        },
        merge,
      );
    }
    default:
      fail("Unknown action.");
  }
}
async function community(a, me, token) {
  const db = rest(token);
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
      visible: contacts([
        ...(await db("rpc/get_visible_contacts", "POST", {
          target_user_id: uuid(a.id),
        })),
        ...(me && a.direct
          ? await db("rpc/direct_contacts", "POST", { other_id: uuid(a.id) })
          : []),
      ]),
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
            "connection_requests?order=created_at.desc,id",
            "notifications?order=created_at.desc,id",
            "profile_contacts?order=id",
            "notification_preferences",
          ].map(read),
        )
      : [],
    me ? db("rpc/is_admin", "POST", {}) : false,
    me ? read("member_links?order=created_at.desc,id").catch(() => null) : null,
    notifyIndexNow(a.op, changed),
  ]);
  const [
    own = [],
    myComments = [],
    reactions = [],
    saved = [],
    followed = [],
    requests = [],
    notes = [],
    channels = [],
    prefs = [],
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
          score: 0,
          status: states[p.status] || "",
          time: Date.parse(p.created_at),
          comments: [],
          active: [],
          counts: {
            face: n.face_this_too || 0,
            urgent: n.needs_attention || 0,
            interest: n.want_to_solve || 0,
          },
        },
      ];
    }),
  );
  for (const c of comments)
    feed.get(c.problem_id)?.comments.push({
      id: c.id,
      text: c.content,
      person:
        c.is_anonymous || (c.is_problem_author && feed.get(c.problem_id)?.anon)
          ? null
          : users.get(c.author_id),
      parent: c.parent_comment_id,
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
  const connections = requests.map((r) => {
    const incoming = r.sender_id !== me,
      p = feed.get(r.problem_id);
    return {
      id: r.id,
      incoming,
      post: r.problem_id,
      state: r.status[0].toUpperCase() + r.status.slice(1),
      person: incoming
        ? users.get(r.sender_id)
        : r.status === "accepted"
          ? p?.person
          : null,
    };
  });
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
    categories: [...categories.values()],
    posts: [...feed.values()],
    network: memberLinks
      ?.map((r) => ({
        id: r.id,
        kind: r.kind,
        state: r.status,
        incoming: r.recipient === me,
        person: users.get(r.sender === me ? r.recipient : r.sender),
      }))
      .filter((r) => r.person),
    requests: connections,
    reports,
    self: self && {
      ...self,
      contacts: contacts(channels),
      badges: awards
        .filter((r) => r.user_id === me)
        .map((r) => catalog.get(r.badge_id)?.name)
        .filter(Boolean),
      prefs: [
        prefs[0]?.email_solution_request && "incoming",
        prefs[0]?.email_connection_accepted && "accepted",
      ].filter(Boolean),
      notes: notes.map((n) => ({
        id: n.problem_id,
        text: n.message,
        unread: !n.is_read,
      })),
    },
  };
}
module.exports = { identity, community, write };
