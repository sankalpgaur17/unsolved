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
