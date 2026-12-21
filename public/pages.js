// Account pages. Each page route renders an empty #account-page shell; this fills it once `d` has loaded.
const views = {};
function inPage(fn) {
  host = $("#account-body");
  host.classList.add("as-panel");
  try {
    fn();
  } finally {
    host = null;
  }
}
views.settings = () => inPage(settings);
views.following = () => inPage(followingPanel);
views.followers = () => inPage(followersPanel);
function signInPrompt() {
  return (
    "<article><h2>Sign in to continue</h2><p>Sign in to see this page.</p>" +
    btn("log-in", "Sign in", "login()", "primary") +
    "</article>"
  );
}
function renderAccountPage() {
  const root = $("#account-page");
  if (!root || !d) return;
  const body = $("#account-body");
  if (!d.self) {
    body.innerHTML = signInPrompt();
    icons();
    return;
  }
  body.classList.remove("as-panel");
  const view = views[root.dataset.view];
  if (view) view(body, root.dataset);
  icons();
}
// "Show more" state survives redraws; it is kept per page address (including the tab).
const pageLimits = {};
const pageKey = () => location.pathname + location.search;
const pageLimit = () => pageLimits[pageKey()] || 10;
function showMore(view, limit) {
  pageLimits[pageKey()] = limit;
  renderAccountPage();
}
function timeline(posts, empty, limit = 10, more = "") {
  if (!posts.length) return `<p class="empty">${esc(empty)}</p>`;
  const rows = [...posts].sort((a, b) => b.time - a.time);
  return (
    '<div class="timeline">' +
    rows
      .slice(0, limit)
      .map(
        (p) =>
          card(p) +
          (p.draft ? btn("pencil", "Edit", `edit('${p.id}')`, "outline") : ""),
      )
      .join("") +
    "</div>" +
    (rows.length > limit && more
      ? btn("", "Show more", `${more}(${limit + 10})`, "outline more")
      : "")
  );
}
const myTabs = {
  published: [
    "Published",
    (p) => p.owner && !p.draft,
    "No problems posted yet.",
  ],
  drafts: ["Drafts", (p) => p.owner && p.draft, "No drafts yet."],
  followed: [
    "Followed",
    (p) => p.active.includes("follow"),
    "You are not following any problems yet.",
  ],
};
views["my-problems"] = (body) => {
  const limit = pageLimit();
  const q = new URLSearchParams(location.search).get("tab");
  const key = myTabs[q] ? q : "published";
  const [, keep, empty] = myTabs[key];
  body.innerHTML =
    '<div class="row"><h1>My problems</h1>' +
    space +
    btn("plus", "Post a problem", "gate(()=>edit())", "primary") +
    '</div><div class="tabs" role="tablist">' +
    Object.entries(myTabs)
      .map(
        ([k, [t]]) =>
          `<button class="tab" role="tab" aria-selected="${k === key}" onclick="myTab('${k}')">${t}</button>`,
      )
      .join("") +
    "</div>" +
    timeline(d.posts.filter(keep), empty, limit, "moreMine");
};
function myTab(k) {
  history.replaceState(
    null,
    "",
    k === "published" ? location.pathname : "?tab=" + k,
  );
  renderAccountPage();
}
function moreMine(limit) {
  showMore("my-problems", limit);
}
// Newest activity that matters to this member: their own comments, or any comment on their problem.
function threadTime(p) {
  const relevant = p.owner ? p.comments : p.comments.filter((c) => c.mine);
  return Math.max(0, ...relevant.map((c) => c.time || 0)) || p.time;
}
function threads() {
  return d.posts
    .filter(
      (p) =>
        !p.draft &&
        (p.comments.some((c) => c.mine) || (p.owner && p.comments.length)),
    )
    .sort((a, b) => threadTime(b) - threadTime(a));
}
function thread(p) {
  const replies = p.comments.filter((c) => (p.owner ? true : c.mine));
  return (
    card(p) +
    '<div class="thread-replies">' +
    replies
      .map(
        (c) =>
          '<div class="item">' +
          person(c.person, "Anonymous") +
          (c.time ? " <small>" + age(c) + "</small>" : "") +
          (c.parent
            ? "<p><small>Replying to “" +
              esc(
                p.comments.find((x) => x.id === c.parent)?.text.slice(0, 65) ||
                  "Removed",
              ) +
              "”</small></p>"
            : "") +
          "<p>" +
          esc(c.text) +
          "</p></div>",
      )
      .join("") +
    btn(
      "messages-square",
      "Open full discussion",
      `detail('${p.id}')`,
      "outline",
    ) +
    "</div>"
  );
}
views.discussions = (body) => {
  const limit = pageLimit();
  const rows = threads();
  body.innerHTML =
    "<h1>Discussions</h1>" +
    (rows.length
      ? '<div class="timeline">' +
        rows.slice(0, limit).map(thread).join("") +
        "</div>" +
        (rows.length > limit
          ? btn("", "Show more", `moreThreads(${limit + 10})`, "outline more")
          : "")
      : '<p class="empty">Discussions you join and replies on your problems will appear here.</p>');
};
function moreThreads(limit) {
  showMore("discussions", limit);
}
function socialLinks(x) {
  return Object.entries(x.contacts || {})
    .filter(([k]) => ["X", "LinkedIn"].includes(k))
    .map(([k, c]) =>
      c.value
        ? `<a class="outline" href="${"https://" + (k === "X" ? "x.com/" : "www.linkedin.com/in/") + encodeURIComponent(c.value)}" target="_blank" rel="noopener noreferrer">${esc(k + " · " + c.value)}</a>`
        : "",
    )
    .join("");
}
function profileHeader(x, extra) {
  return (
    '<header class="profile-head">' +
    avatar(x) +
    "<div><h1>" +
    esc(x.name) +
    '</h1><p class="muted">@' +
    esc(x.handle) +
    (x.profession ? " · " + esc(x.profession) : "") +
    "</p>" +
    (x.bio ? "<p>" + esc(x.bio) + "</p>" : "") +
    (extra || "") +
    "</div></header>"
  );
}
views.profile = (body) => {
  const limit = pageLimit();
  const u = d.self,
    count = (l) => (Array.isArray(l) ? l.length : "—");
  body.innerHTML =
    profileHeader(
      u,
      '<div class="row">' +
        btn("pencil", "Edit profile", "editMyProfile()", "outline") +
        `<a class="rail-stat" href="/following"><b>${count(d.network)}</b> Following</a>` +
        `<a class="rail-stat" href="/followers"><b>${count(u.followers)}</b> Followers</a></div>`,
    ) +
    "<h2>Problems</h2>" +
    timeline(
      d.posts.filter((p) => p.owner && !p.draft && !p.anon),
      "You have not posted a public problem yet.",
      limit,
      "moreProfile",
    );
};
function editMyProfile() {
  inPage(editAccount);
}
function moreProfile(limit) {
  showMore("profile", limit);
}
views.member = async (body, data) => {
  const limit = pageLimit();
  const handle = (data.handle || "").replace(/^@/, "");
  let x = d.posts.map((p) => p.person).find((m) => m && m.handle === handle);
  if (!x) {
    try {
      x = (await api({ op: "lookup", handle })).member;
    } catch {}
  }
  if (!x) {
    body.innerHTML = '<p class="empty">Member not found.</p>';
    return;
  }
  if (x.i === d.me) return location.replace("/profile");
  if (!d.demo) {
    try {
      const r = await api({ op: "contacts", id: x.i });
      x = { ...x, ...r.details, contacts: r.visible };
    } catch {}
  }
  body.innerHTML =
    profileHeader(
      x,
      networkButtons(x) + socialLinks(x) + badgeChips(x.badges || []),
    ) +
    "<h2>Problems</h2>" +
    timeline(
      d.posts.filter((p) => p.person?.i === x.i && !p.draft),
      "No public problems yet.",
      limit,
      "moreMember",
    );
  icons();
};
function moreMember(limit) {
  showMore("member", limit);
}
