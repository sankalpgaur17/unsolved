const $ = (s) => document.querySelector(s),
  dlg = $("dialog"),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;"),
  icon = (n) => (n ? '<i data-lucide="' + n + '"></i>' : ""),
  icons = () => lucide.createIcons(),
  space = '<span class="spacer"></span>',
  btn = (i, t, f, c = "", hint = "") =>
    `<button type="button" class="${c}" onclick="${esc(f)}" title="${esc(hint || i || "")}" aria-label="${esc(hint || t.replace(/<[^>]*>/g, "") || i)}">${icon(i)}${t}</button>`,
  field = (k, t, v = "", extra = "") =>
    `<label>${t}<input name="${k}" value="${esc(v)}" ${extra}></label>`,
  select = (k, t, opts, v) =>
    `<label>${t}<select name="${k}">${opts.map((o) => `<option ${v === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`,
  check = (k, t, v) =>
    `<label><input name="${k}" type="checkbox" ${v ? "checked" : ""}> ${t}</label>`;
const cats = [
    "Technology",
    "Healthcare",
    "Education",
    "Environment",
    "Transportation",
    "Finance",
    "Everyday Life",
    "Accessibility",
    "Food & Agriculture",
    "Housing",
    "Business",
    "Mental Health",
    "Energy",
    "Manufacturing",
    "Public Services",
    "Social Impact",
    "Arts",
    "Fitness",
    "Animals",
    "Logistics",
    "Research",
    "Security",
    "Retail",
    "Other",
  ],
  symbols = [
    "laptop",
    "heart-pulse",
    "graduation-cap",
    "leaf",
    "bus-front",
    "landmark",
    "coffee",
    "accessibility",
  ],
  colors = [
    "#5862bd",
    "#c44561",
    "#be7618",
    "#268060",
    "#3178ac",
    "#9070b9",
    "#aa5732",
    "#337274",
  ],
  statuses = ["No status", "Looking for solutions", "Closed"],
  levels = ["Hidden", "Public", "Logged-in users", "Accepted connections"];
let d,
  mode = "Trending",
  filters = {},
  expanded = false,
  resume,
  timeout;
const active = (v) => (v ? "active" : ""),
  post = (id) => d.posts.find((p) => p.id === id),
  age = (p) => {
    let m = Math.floor((Date.now() - p.time) / 60000);
    return m < 1
      ? "Just now"
      : m < 60
        ? m + "m ago"
        : m < 1440
          ? Math.floor(m / 60) + "h ago"
          : Math.floor(m / 1440) + "d ago";
  },
  color = (c) => "--c:" + colors[cats.indexOf(c) % 8];
function toast(t) {
  let el = $("output");
  (dlg.open ? dlg : document.body).append(el);
  el.hidden = false;
  el.textContent = t;
  clearTimeout(timeout);
  timeout = setTimeout(() => (el.hidden = true), 2600);
}
function feedbackForm() {
  modal(
    "Share feedback",
    "<p>What could we improve? Only the team can see your message and account ID.</p>" +
      select("kind", "Type", ["Suggestion", "Bug", "Other"], "Suggestion") +
      '<label>Message<textarea name="message" required maxlength="1500" placeholder="Tell us about your experience…"></textarea></label>',
    "Send feedback",
    async ({ kind, message }) => {
      if (!message.trim()) throw Error("Please enter a message.");
      await api({ op: "feedback", kind, message: message.trim() });
      closeBox();
      toast("Thanks for sharing your feedback.");
    },
  );
}

// Capture the initiating control even in browsers that don't focus on tap.
let clicked;
document.addEventListener(
  "click",
  (e) => {
    clicked = e.target.closest("button");
    setTimeout(() => (clicked = null), 0);
  },
  true,
);
function busy(button) {
  if (!button || button.disabled) return () => {};
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  return () => {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  };
}
function modal(title, html, submit, callback) {
  dlg.className = "";
  $("#panel").innerHTML =
    `<div class="row"><h2 id="dialog-title">${esc(title)}</h2>${space}${btn("x", "", "closeBox()", "", "Close")}</div><form>${html}<div class="error" role="alert"></div>${submit ? '<button class="primary">' + submit + "</button>" : ""}</form>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const form = e.target,
      submit = form.querySelector("button.primary:not([type=button])");
    if (submit?.disabled) return;
    const restore = busy(submit);
    Promise.resolve(callback?.(Object.fromEntries(new FormData(form))))
      .catch((err) => (form.querySelector(".error").textContent = err.message))
      .finally(() => {
        restore();
      });
  };
  icons();
}
function closeBox() {
  dlg.close();
  if ($("#public-reader") && !$("#public-reader").hidden) {
    location.assign("/#problems");
    return;
  }
  if (history.state?.problem)
    history.replaceState(null, "", history.state.from || location.pathname);
}
dlg.oncancel = (e) => {
  if (dlg.querySelector("[aria-busy]")) e.preventDefault();
  else closeBox();
};
dlg.onclick = (e) => {
  const r = dlg.getBoundingClientRect();
  if (
    e.target === dlg &&
    !dlg.querySelector("[aria-busy]") &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    closeBox();
};
// Only used when the preview strips the server's HttpOnly cookie.
let tabSession;
try {
  tabSession = sessionStorage.getItem("unsolved-session");
} catch {}
async function api(a = {}) {
  const restore = busy(clicked);
  try {
    return await request(a);
  } finally {
    restore();
  }
}
async function request(a) {
  let v;
  try {
    const r = await fetch("/api", {
      signal: AbortSignal.timeout(30000),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(tabSession ? { "X-Unsolved-Session": tabSession } : {}),
      },
      body: JSON.stringify(a),
    });
    v = await r.json();
  } catch {
    const message =
      "Couldn’t reach Unsolved. Check your connection and try again.";
    toast(message);
    throw Error(message);
  }
  if (v.received) return v;
  if (v.error === "Please sign in again to continue.") {
    toast(v.error);
    setTimeout(() => login(), 0);
    throw new Error(v.error);
  }
  if (v.error) {
    toast(v.error);
    throw Error(v.error);
  }
  if (v.member || v.visible || v.sent || v.setup) return v;
  if (v.tabSession || !v.self || a.op === "login" || a.op === "onboard") {
    tabSession = v.tabSession;
    delete v.tabSession;
    try {
      if (tabSession) sessionStorage.setItem("unsolved-session", tabSession);
      else sessionStorage.removeItem("unsolved-session");
    } catch {}
  }
  if (v.categories?.length) {
    const order = cats.slice(0, 8);
    cats.splice(
      0,
      cats.length,
      ...order.filter((c) => v.categories.includes(c)),
      ...v.categories.filter((c) => !order.includes(c)),
    );
  }
  d = v;
  draw();
}
function gate(f) {
  if (d.self) return f();
  login(f);
}
function login(f) {
  resume = f;
  modal(
    "Sign in",
    d.demo
      ? "<p>Local demo • Choose a sample member. These accounts are shared. Use fictional details only.</p>" +
          [0, 1, 2, 3, 4, 5]
            .map((n) =>
              btn(
                "",
                avatar({ pic: [11, 47, 32, 68, 44, 12][n] }) +
                  [
                    "Alex Morgan",
                    "Maya Chen",
                    "Priya Shah",
                    "Daniel Park",
                    "Sarah Lee",
                    "James Wilson",
                  ][n],
                `enter({index:${n}})`,
                "cat",
              ),
            )
            .join("")
      : field("email", "Email", "", "type=email required"),
    d.demo ? "" : "Send code",
    (a) => sendCode(a.email),
  );
}
async function sendCode(email) {
  await api({ email, op: "login" });
  modal(
    "Check your email",
    "<p>Enter the six-digit code sent to <strong>" +
      esc(email) +
      "</strong>. It expires in 10 minutes.</p>" +
      field(
        "code",
        "Verification code",
        "",
        'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required',
      ) +
      btn("", "Change email", "login(resume)") +
      btn("", "Resend code", "sendCode(" + JSON.stringify(email) + ")"),
    "Verify code",
    (a) => enter({ ...a, email }),
  );
  $("[name=code]").focus();
}
async function enter(a) {
  const result = await api({ op: "login", ...a });
  if (result?.setup) {
    modal(
      "Finish your profile",
      "<p>Your email is verified. These details will appear on your public profile.</p>" +
        field("name", "Display name", "", 'required maxlength="80"') +
        field(
          "handle",
          "Username",
          "",
          'required pattern="[a-zA-Z0-9_]{3,25}" placeholder="3–25 letters, numbers or underscores"',
        ),
      "Save profile",
      (b) => enter({ ...b, op: "onboard", verification: result.verification }),
    );
    return;
  }
  closeBox();
  resume?.();
}
const avatar = (x) =>
    x?.pic
      ? `<img src="/${x.pic}.jpg" alt="">`
      : `<span class="avatar">${x ? esc(x.name[0]) : icon("ghost")}</span>`,
  person = (x, label = "Anonymous") =>
    x
      ? btn(
          "",
          avatar(x) + esc(x.name),
          `profile(${JSON.stringify(x.i)})`,
          "person",
        )
      : `<span class="row">${avatar(null)}${label}</span>`;
const byline = (p) => (p.starter ? "" : person(p.person) + " · ");
let foundMember;
async function findMember({ handle }) {
  foundMember = (await api({ op: "lookup", handle })).member;
  await profile(foundMember.i);
}
async function membership(id, action, back) {
  const release = busy(clicked);
  try {
    await api({ op: "member", id, action });
    if (back) await profile(back);
    else connections();
  } finally {
    release();
  }
}
function networkButtons(x) {
  if (!d.network || x.i === d.me) return "";
  const links = d.network.filter((l) => l.person.i === x.i);
  const follow = links.find((l) => l.kind === "follow"),
    connect = links.find((l) => l.kind === "connect");
  const action = (label, icon, id, op) =>
    btn(icon, label, `membership('${id}','${op}','${x.i}')`, "outline");
  return (
    '<div class="row">' +
    (follow
      ? action("Unfollow", "user-minus", follow.id, "remove")
      : action("Follow", "user-plus", x.i, "follow")) +
    (!connect
      ? action("Connect", "users", x.i, "connect")
      : btn(
          "users",
          connect.state === "accepted"
            ? "Connected"
            : connect.state === "declined"
              ? "Declined"
              : connect.incoming
                ? "Review request"
                : "Request sent",
          "connections()",
          "outline",
        )) +
    "</div>" +
    (!connect
      ? "<small>Connecting shares contact details marked for accepted connections once both people agree.</small>"
      : "")
  );
}
async function profile(i) {
  let x = [
    ...d.posts.flatMap((p) => [p.person, ...p.comments.map((c) => c.person)]),
    ...d.requests.map((r) => r.person),
    ...(d.network || []).map((r) => r.person),
    foundMember,
  ].find((x) => x?.i === i);
  if (!d.demo)
    x = {
      ...x,
      contacts: (
        await api({
          op: "contacts",
          id: i,
          direct: d.network?.some(
            (l) =>
              l.kind === "connect" &&
              l.state === "accepted" &&
              l.person.i === i,
          ),
        })
      ).visible,
    };
  modal(
    x.name,
    avatar(x) +
      " @" +
      esc(x.handle) +
      "<p>" +
      esc(x.bio) +
      "</p>" +
      networkButtons(x) +
      Object.entries(x.contacts)
        .map(([k, c]) =>
          c.value
            ? `<a class="outline" href="${k === "Email" ? "mailto:" + encodeURIComponent(c.value) : "https://" + (k === "X" ? "x.com/" : "www.linkedin.com/in/") + encodeURIComponent(c.value)}" target="_blank" rel="noopener noreferrer">${esc(k + " · " + c.value)}</a>`
            : "",
        )
        .join("") +
      (x.badges || []).map((b) => btn("award", esc(b), "", "active")).join("") +
      "<h3>Public problems</h3>" +
      links(d.posts.filter((p) => p.person?.i === i && !p.draft)),
  );
}
function draw() {
  $("#account").innerHTML =
    btn(
      "users-round",
      "<span>Connections</span>" +
        (d.network?.some((l) => l.incoming && l.state === "pending") ? "•" : ""),
      "gate(connections)",
      "",
      "Connections",
    ) +
    btn(
      "bell",
      d.self?.notes.some((n) => n.unread) ? "•" : "",
      "gate(notes)",
      "",
      "Notifications",
    ) +
    (d.self
      ? btn("", avatar(d.self), "dashboard()", "", "Dashboard")
      : btn("", "Sign in", "login()", "outline"));
  document.querySelectorAll("[data-post]").forEach((b) => (b.disabled = false));
  $("#feedback").disabled = false;
  if (!$("#query")) {
    icons();
    return;
  }
  $("#q").value = $("#query").value;
  $("#clearSearch").hidden = !$("#query").value;
  const q = $("#query").value.toLowerCase().trim().replace(/^#/, "");
  const pub = d.posts.filter((p) => !p.draft);
  let rows = pub.filter(
    (p) =>
      (!q ||
        [p.title, p.category, p.body, ...p.tags]
          .join(" ")
          .toLowerCase()
          .includes(q)) &&
      (mode !== "Saved" || p.active.includes("save")) &&
      (!filters.category || p.category === filters.category) &&
      (!filters.status || p.status === filters.status) &&
      (!filters.empty || !p.requested) &&
      (!filters.tag || p.tags.includes(filters.tag)) &&
      (!filters.days || Date.now() - p.time < +filters.days * 86400000) &&
      (!filters.location ||
        p.location?.toLowerCase().includes(filters.location.toLowerCase())),
  );
  let score = (p) => p.score + p.counts.face;
  let rank = (p) =>
    mode === "Latest"
      ? p.time
      : mode === "Most discussed"
        ? p.comments.length
        : mode === "Most faced"
          ? score(p)
          : trending(p);
  rows.sort((a, b) => rank(b) - rank(a));
  discovery(pub, rows);
  $("#active").innerHTML = Object.keys(filters).length
    ? '<div class="row">' +
      Object.entries(filters)
        .map(([k, v]) =>
          btn(
            "x",
            esc(k === "empty" ? "No requests" : k === "days" ? v + " days" : v),
            `delete filters['${k}'];draw()`,
            "active",
          ),
        )
        .join("") +
      btn("", "Clear all", "filters={};draw()") +
      "</div>"
    : "";
  $("#list").innerHTML =
    !pub.length && mode !== "Saved" && !q && !Object.keys(filters).length
      ? '<article class="welcome">' +
        icon("lightbulb") +
        "<h2>What problem keeps coming up?</h2><p>Describe what happened, who it affects and what you’ve tried. You can share it anonymously.</p>" +
        btn("plus", "Share the first problem", "gate(()=>edit())", "primary") +
        "</article>"
      : rows.slice(0, limit).map(tile).join("") ||
        "<article><h3>No problems here yet</h3>" +
          btn("compass", "Explore all problems", "reset()") +
          "</article>";
  $("#chips").innerHTML =
    btn(
      "",
      "All topics",
      "delete filters.category;draw()",
      active(!filters.category),
    ) +
    cats
      .slice(0, expanded ? cats.length : 6)
      .map((c) =>
        btn(
          "",
          esc(c),
          `category(${JSON.stringify(c)})`,
          active(filters.category === c),
        ),
      )
      .join("") +
    btn(
      expanded ? "chevron-up" : "chevron-down",
      expanded ? "Less" : "More",
      "expanded=!expanded;draw()",
    );
  $("#feedback").disabled = false;
  icons();
}
function theme() {
  const dark =
    getComputedStyle(document.documentElement).colorScheme === "dark";
  localStorage.theme = document.documentElement.dataset.theme = dark
    ? "light"
    : "dark";
}
function tab(v) {
  mode = v;
  draw();
}
function reset() {
  if (!$("#query")) {
    location.assign("/#problems");
    return;
  }
  $("#query").value = "";
  filters = {};
  tab("Trending");
  browse();
}
function category(c) {
  filters.category = c;
  draw();
  browse();
}
function randomPost() {
  let l = d.posts.filter((p) => !p.draft);
  if (l.length) detail(l[Math.floor(Math.random() * l.length)].id);
  else toast("No published problems yet.");
}
function filterBox() {
  modal(
    "Filters",
    select("category", "Category", ["", ...cats], filters.category) +
      select("status", "Status", ["", ...statuses.slice(1)], filters.status) +
      select(
        "tag",
        "Tag",
        ["", ...new Set(d.posts.flatMap((p) => p.tags))],
        filters.tag,
      ) +
      select(
        "days",
        "Posted in the last (days)",
        ["", "1", "7", "30"],
        filters.days,
      ) +
      field("location", "Location", filters.location) +
      (d.demo
        ? check("empty", "Without solution requests", filters.empty)
        : "") +
      btn("", "Clear all", "filters={};closeBox();draw()"),
    "Apply filters",
    (a) => {
      filters = Object.fromEntries(Object.entries(a).filter(([, v]) => v));
      closeBox();
      draw();
    },
  );
}
function tag(t) {
  return btn(
    "",
    "#" + esc(t),
    `closeBox();filters.tag=${JSON.stringify(t)};draw();browse()`,
    "tag",
  );
}
function card(p, full = false) {
  let go = `detail('${p.id}')`,
    act = (k, i, t, h) =>
      btn(
        i,
        t,
        `gate(()=>react('${p.id}','${k}',${full}))`,
        active(p.active.includes(k)),
        h,
      );
  return `<article><div class="meta">${byline(p)}${age(p)} ${space}${p.status ? '<span class="' + (p.status === "Closed" ? "tag" : "badge") + '">' + p.status + "</span>" : ""}${act("save", "bookmark", "", "Save problem")}</div>
<h2><a href="/problems/${p.id}" onclick="event.preventDefault();${go}">${esc(p.title)}</a></h2><p class="${full ? "" : "clip"}">${esc(p.body)}</p><div class="row"><span style="${color(p.category)}">${btn("", esc(p.category), `closeBox();category(${JSON.stringify(p.category)})`, "tag category")}</span>${p.tags.map(tag).join("")}${esc(p.location)}</div>
<div class="actions">${act("face", "hand", "<b>" + (p.score + p.counts.face) + "</b><span> I face this too</span>", "I face this too")}${btn("message-circle", p.comments.length + "<span> Comments</span>", go, "", "Discussion")}${space}${act("follow", "bell", p.active.includes("follow") ? "Following" : "Follow", "Follow")}${btn("share-2", "", `share('${p.id}')`, "", "Share link")}${btn("ellipsis", "", `options('${p.id}')`, "", "More actions")}</div></article>`;
}
async function share(id) {
  try {
    await navigator.clipboard.writeText(location.origin + "/problems/" + id);
    toast("Link copied");
  } catch {
    prompt("Copy link", location.origin + "/problems/" + id);
  }
}
async function react(id, kind, full) {
  await api({ op: "react", id, kind, remove: post(id)?.active.includes(kind) });
  if (full) detail(id);
}
function options(id) {
  let p = post(id);
  modal(
    "Problem actions",
    btn("book-open", "Open discussion", `detail('${id}')`, "cat") +
      (p.owner
        ? btn("pencil", "Edit problem", `edit('${id}')`, "cat") +
          btn(
            "trash",
            "Delete problem",
            "removePost(" + JSON.stringify(id) + ")",
            "cat",
          )
        : btn("flag", "Report problem", `gate(()=>report('${id}'))`, "cat")),
  );
}
function report(id, comment) {
  modal(
    "Report content",
    select("reason", "Reason", [
      "Spam",
      "Harassment",
      "Misleading information",
      "Duplicate",
      "Irrelevant content",
    ]),
    "Submit report",
    async (a) => {
      await api({ ...a, op: "report", id, comment });
      closeBox();
      toast("Report submitted");
    },
  );
}
function detail(id, parent) {
  let p = post(id);
  if (!p) return toast("Problem unavailable");
  if (!$("#view-home") && $("#public-reader")?.dataset.id !== id) {
    location.assign("/problems/" + encodeURIComponent(id));
    return;
  }
  const expandedView = openRoute(id);
  let r = d.requests.find((x) => x.post === id && !x.incoming);
  modal(
    "Problem",
    card(p, true) +
      '<div class="row">' +
      (p.owner
        ? btn("pencil", "Edit problem", `edit('${id}')`, "primary")
        : p.starter || p.status === "Closed"
          ? ""
          : r
            ? btn("users", r.state, "connections()", "outline")
            : btn(
                "lightbulb",
                "I have a solution",
                `gate(()=>offer('${id}'))`,
                "primary",
              )) +
      ["urgent", "interest"]
        .map((k, i) =>
          btn(
            i ? "hammer" : "flame",
            (i ? "I want to solve this" : "Needs attention") +
              " " +
              p.counts[k],
            `gate(()=>react('${id}','${k}',true))`,
            active(p.active.includes(k)),
          ),
        )
        .join("") +
      "</div><hr><h3>Discussion</h3>" +
      p.comments
        .map(
          (c) =>
            `<div class="item">${person(c.person, "Anonymous Author")}${c.parent ? "<p><small>Reply to “" + esc(p.comments.find((x) => x.id === c.parent)?.text.slice(0, 65) || "Removed") + "”</small></p>" : ""}<p>${esc(c.text)}</p>${btn("reply", "Reply", `detail('${id}','${c.id}')`)}${btn("flag", "", `gate(()=>report('${id}','${c.id}'))`)}</div>`,
        )
        .join("") +
      '<textarea name="text" required placeholder="' +
      (parent ? "Write a reply" : "Join the discussion") +
      '"></textarea>',
    parent ? "Reply" : "Comment",
    (a) =>
      gate(async () => {
        await api({ ...a, op: "comment", id, parent });
        detail(id);
        dlg.scrollTop = dlg.scrollHeight;
      }),
  );
  dlg.className = expandedView ? "reader" : "drawer";
  if (!expandedView)
    $("#dialog-title").insertAdjacentHTML(
      "afterend",
      btn("expand", "Expand", `expandProblem('${id}')`),
    );
  const related = d.posts
    .filter((x) => !x.draft && x.category === p.category && x.id !== id)
    .slice(0, 3);
  if (related.length)
    $("#panel").insertAdjacentHTML(
      "beforeend",
      '<section class="item"><h3>Related problems</h3>' +
        related
          .map((x) =>
            btn("arrow-right", esc(x.title), `detail('${x.id}')`, "cat"),
          )
          .join("") +
        "</section>",
    );
  icons();
  if (parent) $("textarea").focus();
}
function edit(id) {
  let p = post(id) || {};
  const draftKey = "unsolved-draft:" + d.me + ":" + (id || "new");
  modal(
    id ? "Edit problem" : "Post a problem",
    field("title", "Title", p.title, 'required maxlength="200"') +
      '<label>Description<textarea name="body" required maxlength="6000">' +
      esc(p.body) +
      "</textarea></label>" +
      select("category", "Category", ["", ...cats], p.category) +
      "<details><summary>Add details</summary>" +
      select("status", "Status (optional)", statuses, p.status) +
      field(
        "tags",
        "Tags (up to five, separated by commas)",
        p.tags?.join(", "),
      ) +
      field("location", "Location", p.location) +
      "</details>" +
      (id
        ? p.anon
          ? "<p>Anonymous post</p>"
          : ""
        : check("anon", "Post anonymously")) +
      '<details id="preview"><summary>Live preview</summary><article></article></details><small id="autosave"></small>' +
      (!id || p.draft
        ? btn("file", "Save draft", "saveDraft()", "outline")
        : "") +
      (id ? btn("trash", "Delete", `removePost('${id}')`) : ""),
    "Publish",
    async (a) => {
      await api({ ...a, id, op: "post" });
      closeBox();
      sessionStorage.removeItem(draftKey);
      reset();
      tab("Latest");
      toast("Published");
    },
  );
  $("[name=category]").required = true;
  wireEditor(draftKey, p.anon);
  window.saveDraft = async () => {
    if (!$("form").reportValidity()) return;
    await api({
      ...Object.fromEntries(new FormData($("form"))),
      id,
      op: "post",
      draft: true,
    });
    sessionStorage.removeItem(draftKey);
    dashboard();
  };
}
function removePost(id) {
  const p = post(id);
  if (!p?.owner) return;
  const item = p.draft ? "draft" : "problem";
  const panel = $("#panel");
  const previous = document.createDocumentFragment();
  previous.append(...panel.childNodes);
  modal(
    "Delete this " + item + "?",
    "<strong>" +
      esc(p.title) +
      "</strong><p>" +
      (p.draft
        ? "This permanently removes your draft."
        : "This permanently removes the problem, comments and related requests.") +
      " This cannot be undone.</p>" +
      btn("", "Cancel", "", "outline"),
    "Delete " + item,
    async () => {
      const form = $("form"),
        submit = form.querySelector("button.primary");
      const controls = panel.querySelectorAll("button");
      controls.forEach((b) => (b.disabled = true));
      submit.textContent = "Deleting…";
      try {
        await api({ op: "delete", id });
        if (post(id))
          throw Error(
            "The item is still visible. Refresh to check its status.",
          );
        if (panel.contains(form)) closeBox();
        toast(p.draft ? "Draft deleted" : "Problem deleted");
      } finally {
        controls.forEach((b) => (b.disabled = false));
        submit.textContent = "Delete " + item;
      }
    },
  );
  const cancel = panel.querySelector("form .outline");
  cancel.onclick = () => {
    panel.replaceChildren(previous);
    icons();
  };
  cancel.focus();
}
function offer(id) {
  modal(
    "Request a connection",
    "<p>The author will see your profile and can accept or decline. Check your contact settings so they can reach you. Conversations take place outside Unsolved.</p>" +
      btn("settings", "Contact settings", "settings()"),
    "Send request",
    async () => {
      await api({ op: "request", id });
      connections();
    },
  );
}
function peoplePanel() {
  if (!d.network) return "";
  const following = d.network.filter((l) => l.kind === "follow");
  const requests = d.network.filter(
    (l) => l.kind === "connect" && l.state !== "declined",
  );
  const posts = d.posts.filter(
    (p) =>
      !p.draft && p.person && following.some((l) => l.person.i === p.person.i),
  );
  return (
    field(
      "handle",
      "Find a member by username",
      "",
      "autocomplete=off placeholder=@username",
    ) +
    '<button type="submit" class="primary">Find member</button>' +
    "<h3>People</h3>" +
    (requests
      .map((l) => {
        const action = (label, icon, op) =>
          btn(icon, label, `membership('${l.id}','${op}')`, "outline");
        return (
          '<div class="item">' +
          person(l.person) +
          (l.state === "accepted"
            ? " · Connected " + action("Disconnect", "user-minus", "remove")
            : l.incoming
              ? "<p>Accepting shares contact details marked for connections.</p>" +
                action("Accept", "check", "accepted") +
                action("Decline", "x", "declined")
              : " · Request sent " + action("Cancel request", "x", "remove")) +
          "</div>"
        );
      })
      .join("") ||
      "<p>Connect from a profile without choosing a problem.</p>") +
    "<h3>Following</h3>" +
    (following.map((l) => person(l.person)).join("") ||
      "<p>Follow people to see their public problems here.</p>") +
    (following.length ? links(posts) : "") +
    "<h3>Problem introductions</h3>"
  );
}
function connections() {
  modal(
    "Connections",
    peoplePanel() +
      (d.requests
        .map(
          (r) =>
            `<div class="item">${r.incoming ? "Received" : "Sent"} · ${r.state}<h3>${esc(post(r.post)?.title || "Unavailable problem")}</h3>${r.person ? person(r.person) : ""}${r.incoming && r.state === "Pending" ? "<p>Accepting shares connection-only contact methods on your profile. For anonymous posts, contact the requester yourself to keep your name off the post.</p>" + btn("check", "Accept", `decide('${r.id}',true)`, "primary") + btn("x", "Decline", `decide('${r.id}',false)`) : ""}${r.state === "Accepted" ? (r.person ? "<p>Open their profile for available contact methods.</p>" : "<p>The author can contact you through your profile. Their identity stays private.</p>") : ""}</div>`,
        )
        .join("") ||
        "<p>No requests yet. Choose “I have a solution” on a problem to connect with its author.</p>"),
    undefined,
    d.network ? findMember : undefined,
  );
}
async function decide(request, accept) {
  await api({
    op: "decide",
    id: d.requests.find((r) => r.id === request).post,
    request,
    accept,
  });
  connections();
}
function notes() {
  if (!d.demo && d.self.notes.some((n) => n.unread)) api({ op: "read" });
  modal(
    "Notifications",
    d.self.notes
      .map((n) =>
        btn(
          "bell",
          esc(n.text + (n.title ? " · " + n.title : "")),
          !n.id
            ? "dashboard()"
            : d.requests.some((r) => r.post === n.id) &&
                /solution|accepted/.test(n.text)
              ? "connections()"
              : `detail('${n.id}')`,
          "cat",
        ),
      )
      .join("") || "<p>You’re all caught up.</p>",
  );
}
function links(l) {
  return (
    l
      .map((p) =>
        btn(
          p.draft ? "file" : "arrow-up-right",
          esc(p.title) + (p.anon ? " · Anonymous" : ""),
          `${p.draft ? "edit" : "detail"}('${p.id}')`,
          "cat",
        ),
      )
      .join("") || "<p>Nothing here yet.</p>"
  );
}
function dashboard() {
  let mine = d.posts.filter((p) => p.owner && !p.draft),
    comments = d.posts.flatMap((p) => p.comments).filter((c) => c.mine).length;
  modal(
    d.self.name,
    btn("settings", "Settings", "settings()") +
      btn("moon", "Theme", "theme()") +
      btn(
        "log-out",
        "Sign out",
        "api({op:'logout'}).then(()=>{closeBox();reset()})",
      ) +
      "<h3>My problems</h3>" +
      links(mine) +
      "<h3>Drafts</h3>" +
      links(d.posts.filter((p) => p.draft)) +
      "<h3>Following</h3>" +
      links(d.posts.filter((p) => p.active.includes("follow"))) +
      "<h3>My badges</h3>" +
      (d.self.badges || [])
        .map(
          (n) =>
            '<span class="active tag">' + icon("award") + esc(n) + "</span> ",
        )
        .join("") +
      (
        d.milestones || [
          { name: "First Step", threshold: 1, category: "contributor" },
        ]
      )
        .filter(
          (b) => b.category !== "special" && !d.self.badges?.includes(b.name),
        )
        .filter(
          (b, i, all) => all.findIndex((x) => x.category === b.category) === i,
        )
        .map((b) => {
          const n =
            b.category === "contributor"
              ? mine.length
              : b.category === "community"
                ? comments
                : Math.max(
                    0,
                    ...mine.map(
                      (p) =>
                        p.counts.face - (p.active.includes("face") ? 1 : 0),
                    ),
                  );
          return "<p>" + esc(b.name) + " · " + n + " / " + b.threshold + "</p>";
        })
        .join("") +
      (d.reports || [])
        .map(
          (r) =>
            '<div class="item">' +
            esc(r.reason + " · " + (post(r.post)?.title || "Removed")) +
            btn("check", "Dismiss", `review('${r.id}',false)`) +
            btn(
              d.demo ? "trash" : "check",
              d.demo ? "Remove" : "Mark reviewed",
              `review('${r.id}',true)`,
            ) +
            "</div>",
        )
        .join(""),
  );
}
async function review(report, remove) {
  await api({
    report,
    remove,
    id: d.reports.find((r) => r.id === report).post,
    op: "review",
  });
  dashboard();
}
function settings() {
  let u = d.self;
  modal(
    "Profile and privacy",
    field("name", "Display name", u.name, "required") +
      field("bio", "Bio", u.bio) +
      "<h3>Contact methods</h3>" +
      ["LinkedIn", "X", "Email"]
        .map(
          (k) =>
            field(
              k,
              k + (k === "Email" ? " address" : " username"),
              u.contacts[k]?.value,
              k === "Email" ? "type=email" : "",
            ) +
            select(
              k + "level",
              "Visible to",
              levels,
              levels[u.contacts[k]?.level],
            ),
        )
        .join("") +
      "<h3>Email preferences</h3><p>Preferences are saved. Connection emails are not active yet.</p>" +
      check(
        "incoming",
        "Someone has a solution",
        u.prefs.includes("incoming"),
      ) +
      check(
        "accepted",
        "My connection request is accepted",
        u.prefs.includes("accepted"),
      ),
    "Save changes",
    async (a) => {
      for (let k of ["LinkedInlevel", "Xlevel", "Emaillevel"])
        a[k] = levels.indexOf(a[k]);
      await api({ ...a, op: "profile" });
      dashboard();
    },
  );
}
if (localStorage.theme)
  document.documentElement.dataset.theme = localStorage.theme;
icons();
