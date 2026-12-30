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

// Owner-only dashboard: numbers come from the admin_stats() database function, which refuses non-admins.
views.admin = async (body) => {
  if (!d.admin) {
    body.innerHTML = "<article><h2>Not available</h2><p>This page is for the site owner.</p></article>";
    return;
  }
  body.innerHTML = '<p class="empty">Loading numbers…</p>';
  let s;
  try {
    s = (await api({ op: "adminStats" })).stats;
  } catch {
    body.innerHTML = '<p class="empty">Could not load the numbers. Check that admin.sql has been run in Supabase.</p>';
    return;
  }
  const n = (v) => Number(v || 0).toLocaleString(),
    t = s.totals,
    pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–"),
    card = (label, value, sub = "") =>
      `<div class="ad-card"><small>${esc(label)}</small><b>${esc(String(value))}</b>${sub ? "<span>" + esc(sub) + "</span>" : ""}</div>`;
  const max = Math.max(1, ...s.series.map((x) => x.signups + x.problems + x.comments)),
    bars = s.series
      .map((x, i) => {
        const w = 100 / s.series.length,
          h = (v) => (70 * v) / max;
        let y = 76;
        const seg = (v, c) => {
          y -= h(v);
          return v ? `<rect x="${(i * w + 0.8).toFixed(2)}" y="${y.toFixed(1)}" width="${(w - 1.6).toFixed(2)}" height="${h(v).toFixed(1)}" fill="${c}"><title>${esc(x.day)}: ${v}</title></rect>` : "";
        };
        return seg(x.signups, "var(--amber)") + seg(x.problems, "var(--accent)") + seg(x.comments, "#8db6e3");
      })
      .join("");
  const ease = s.feedback.map((f) => /ease (\d)\/5/.exec(f.message || "")?.[1]).filter(Boolean).map(Number),
    avg = ease.length ? (ease.reduce((a, b) => a + b, 0) / ease.length).toFixed(1) + " / 5" : "–";
  body.innerHTML =
    '<div class="admin"><h2>Admin dashboard</h2><div class="ad-grid">' +
    card("Members", n(t.members), "+" + n(s.last7.signups) + " this week") +
    card("Problems", n(t.problems), "+" + n(s.last7.problems) + " this week") +
    card("Solved", n(t.solved), pct(t.solved, t.problems) + " of problems") +
    card("Comments", n(t.comments), "+" + n(s.last7.comments) + " this week") +
    card("“I face this too” and other reactions", n(t.reactions)) +
    card("Active this week", n(s.active7), pct(s.active7, t.members) + " of members") +
    card("Have contributed", n(s.contributors), pct(s.contributors, t.members) + " of members") +
    card("Feedback ease (latest)", avg, ease.length + " ratings") +
    '</div><section class="ad-chart"><h3>Last 14 days</h3><svg viewBox="0 0 100 78" preserveAspectRatio="none" role="img" aria-label="Daily signups, problems and comments">' +
    bars +
    '</svg><p class="ad-key"><i style="background:var(--amber)"></i>Signups <i style="background:var(--accent)"></i>Problems <i style="background:#8db6e3"></i>Comments</p></section>' +
    '<section><h3>Most faced problems</h3>' +
    (s.top.length ? "<ol>" + s.top.map((x) => `<li>${esc(x.title)} <b>${n(x.faced)}</b></li>`).join("") + "</ol>" : '<p class="empty">Nothing yet.</p>') +
    '</section><section><h3>Latest feedback</h3>' +
    (s.feedback.length
      ? "<ul>" + s.feedback.map((f) => `<li><small>${esc(f.kind)}${f.created_at ? " · " + esc(String(f.created_at).slice(0, 10)) : ""}</small> ${esc(f.message)}</li>`).join("") + "</ul>"
      : '<p class="empty">No feedback yet.</p>') +
    "</section></div>";
};
views.settings = () => inPage(settings);
function signInPrompt() {
  return (
    '<article class="gate"><h2>Sign in to continue</h2><p>Sign in to see this page.</p>' +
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
views.saved = (body) => {
  body.innerHTML =
    "<h1>Saved</h1>" +
    timeline(
      d.posts.filter((p) => !p.draft && p.active.includes("save")),
      "Problems you save appear here. Press the bookmark on any problem.",
      pageLimit(),
      "moreSaved",
    );
};
function moreSaved(limit) {
  showMore("saved", limit);
}
const myTabs = {
  published: [
    "Published",
    (p) => p.owner && !p.draft,
    "No problems posted yet.",
  ],
  drafts: ["Drafts", (p) => p.owner && p.draft, "No drafts yet."],
  solved: [
    "Solved",
    (p) => p.solved,
    "Problems you mark with “I solved this” appear here.",
  ],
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
const socialIcons = {
  LinkedIn:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#0a66c2"/><g fill="#fff"><circle cx="6.6" cy="6.5" r="1.75"/><path d="M5.1 9.6h3v9.3h-3zM9.9 9.6h2.9v1.3c.5-.9 1.6-1.6 3-1.6 3 0 3.6 2 3.6 4.5v5.1h-3v-4.5c0-1.1 0-2.5-1.6-2.5s-1.9 1.2-1.9 2.4v4.6h-3z"/></g></svg>',
  X: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#000"/><path transform="translate(5.1 5.1) scale(.575)" fill="#fff" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
};
// Icons beside the name. Members see their own hidden links too, marked so it is clear nobody else does.
function socialLinks(x) {
  const own = x.i === undefined || x.i === d.me;
  return Object.keys(socialIcons)
    .filter((k) => x.contacts?.[k]?.value)
    .map((k) => {
      const c = x.contacts[k],
        off = own && !c.level,
        label = k + (off ? " (hidden, only you can see this)" : "");
      return `<a class="soc${off ? " off" : ""}" href="${"https://" + (k === "X" ? "x.com/" : "www.linkedin.com/in/") + encodeURIComponent(c.value)}" target="_blank" rel="noopener noreferrer" title="${label}" aria-label="${label}">${socialIcons[k]}${off ? icon("eye-off") : ""}</a>`;
    })
    .join("");
}
function hiddenNote(x) {
  if (x.i !== undefined && x.i !== d.me) return "";
  const off = Object.keys(socialIcons).filter(
    (k) => x.contacts?.[k]?.value && !x.contacts[k].level,
  );
  return off.length
    ? `<span class="soc-note">${icon("eye-off")}Only you can see ${off.join(" and ")}</span>`
    : "";
}
function profileHeader(x, extra) {
  return (
    '<header class="profile-head">' +
    avatar(x) +
    '<div><div class="name-row"><h1>' +
    esc(x.name) +
    "</h1>" +
    socialLinks(x) +
    '</div><p class="muted">@' +
    esc(x.handle) +
    (x.profession ? " · " + esc(x.profession) : "") +
    "</p>" +
    (x.bio ? "<p>" + esc(x.bio) + "</p>" : "") +
    hiddenNote(x) +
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
        `<button type="button" class="rail-stat" aria-label="Following" onclick="openPeople('following')"><b>${count(d.network)}</b> Following</button>` +
        `<button type="button" class="rail-stat" aria-label="Followers" onclick="openPeople('followers')"><b>${count(u.followers)}</b> Followers</button></div>`,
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
      networkButtons(x) + badgeChips(x.badges || []),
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
