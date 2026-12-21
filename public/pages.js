// Account pages. Each page route renders an empty #account-page shell; this fills it once `d` has loaded.
const views = {};
function inPage(fn) {
  host = $("#account-body");
  try {
    fn();
  } finally {
    host = null;
  }
}
views.settings = () => inPage(settings);
views.badges = () => inPage(dashboard);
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
  const view = views[root.dataset.view];
  if (view) view(body, root.dataset);
  icons();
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
views["my-problems"] = (body, _data, limit = 10) => {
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
  views["my-problems"]($("#account-body"), null, limit);
  icons();
}
function threads() {
  return d.posts
    .filter(
      (p) =>
        !p.draft &&
        (p.comments.some((c) => c.mine) || (p.owner && p.comments.length)),
    )
    .sort((a, b) => b.time - a.time);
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
views.discussions = (body, _data, limit = 10) => {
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
  views.discussions($("#account-body"), null, limit);
  icons();
}
