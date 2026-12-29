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
  // The "?" from the logo is the product's status symbol: an open ring with an amber dot while a problem is unsolved,
  // a closed ring with a tick once it is.
  qmark = (solved) =>
    solved
      ? '<svg class="qm solved" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="20" cy="20" r="15"/><path d="M12.5 20.5l5.5 5.5 10-11.5"/></svg>'
      : '<svg class="qm" viewBox="0 0 40 40" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M20 5a15 15 0 1 0 14.2 10" stroke="currentColor" stroke-width="4.5"/><circle cx="31.5" cy="8.5" r="4.2" fill="var(--amber)"/></svg>',
  stateTag = (p) =>
    '<span title="' + esc(p.status || "") + '" class="st ' + (p.status === "Solved" ? "solved" : "unsolved") + '">' + qmark(p.status === "Solved") + (p.status === "Solved" ? "Solved" : "Unsolved") + "</span>",
  btn = (i, t, f, c = "", hint = "") =>
    `<button type="button" class="${c}" onclick="${esc(f)}" title="${esc(hint || i || "")}" aria-label="${esc(hint || t.replace(/<[^>]*>/g, "") || i)}">${icon(i)}${t}</button>`,
  field = (k, t, v = "", extra = "") =>
    `<label>${t}<input name="${k}" value="${esc(v)}" ${extra}></label>`,
  select = (k, t, opts, v) =>
    `<label>${t}<select name="${k}">${opts.map((o) => `<option value="${esc(o)}" ${v === o ? "selected" : ""}>${esc(o || (k === "category" ? "Select a topic" : "Any"))}</option>`).join("")}</select></label>`,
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
  statuses = ["No status", "Looking for solutions", "Solved"],
  levels = ["Hidden", "Public", "Logged-in users"];
let d,
  mode = "Trending",
  filters = {},
  expanded = false,
  openState = "", // "", "open" or "solved"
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

// Ask for feedback once, right after a member's first problem or first comment, while the experience is fresh.
function maybeAskFeedback(what) {
  const key = "unsolved-feedback-asked:" + d.me;
  try {
    if (localStorage.getItem(key)) return;
    const first =
      d.posts.filter((p) => p.owner && !p.draft).length +
      d.posts.flatMap((p) => p.comments).filter((c) => c.mine).length;
    if (first !== 1) return; // only the very first contribution
    localStorage.setItem(key, "1");
  } catch {
    return;
  }
  setTimeout(() => askFeedback(what), 1400);
}
function askFeedback(what) {
  $("#fb-ask")?.remove();
  const el = document.createElement("aside");
  el.id = "fb-ask";
  el.setAttribute("aria-label", "Quick feedback");
  el.innerHTML =
    '<button type="button" class="x" aria-label="Dismiss">×</button><b>How easy was posting your first ' +
    what +
    '?</b><div class="scale" role="group" aria-label="Rating">' +
    [1, 2, 3, 4, 5].map((n) => '<button type="button" data-n="' + n + '">' + n + "</button>").join("") +
    '</div><div class="ends"><span>Hard</span><span>Easy</span></div><form hidden><textarea maxlength="1200" placeholder="Anything we should improve? (optional)"></textarea><button class="primary">Send</button></form>';
  document.body.append(el);
  let rating = 0;
  el.querySelector(".x").onclick = () => el.remove();
  el.querySelectorAll(".scale button").forEach((b) => {
    b.onclick = () => {
      rating = +b.dataset.n;
      el.querySelectorAll(".scale button").forEach((o) => o.classList.toggle("on", o === b));
      el.querySelector("form").hidden = false;
      el.querySelector("textarea").focus();
    };
  });
  el.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const text = el.querySelector("textarea").value.trim(),
      send = el.querySelector(".primary"),
      restore = busy(send);
    try {
      await api({
        op: "feedback",
        kind: "Suggestion",
        message: ("First " + what + " · ease " + rating + "/5" + (text ? " · " + text : "")).slice(0, 1500),
      });
      el.remove();
      toast("Thanks, that helps.");
    } catch (err) {
      restore();
      toast(err.message);
    }
  };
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
let host = null;
const panelEl = () => host || $("#panel");
function modal(title, html, submit, callback) {
  dlg.className = "";
  panelEl().innerHTML = `<div class="row"><h2 id="dialog-title">${esc(title)}</h2>${space}${host ? "" : btn("x", "", "closeBox()", "", "Close")}</div><form>${html}<div class="error" role="alert"></div>${submit ? '<button class="primary">' + submit + "</button>" : ""}</form>`;
  if (!host) {
    if (submit) pinActions(panelEl().querySelector("form"));
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  panelEl().querySelector("form").onsubmit = (e) => {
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
// Keeps a long dialog's action buttons (the ones that end the form) in view while it scrolls.
function pinActions(form) {
  const foot = document.createElement("div"),
    error = form.querySelector(":scope > .error");
  foot.className = "form-foot";
  for (const el of [...form.children].reverse()) {
    if (el === error) continue;
    if (!el.matches("button:not(.cat)")) break;
    foot.prepend(el);
  }
  if (foot.firstChild) form.append(foot);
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
  if (v.members || v.member || v.visible || v.sent || v.setup) return v;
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
    x?.photo && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.photo)
      ? `<img class="avatar" alt="" src="${esc(x.photo)}">`
      : x?.pic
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
async function membership(id, action, back) {
  const release = busy(clicked);
  try {
    await api({ op: "member", id, action });
    renderAccountPage();
  } finally {
    release();
  }
}
function networkButtons(x) {
  if (!d.network || x.i === d.me) return "";
  const follow = d.network.find((l) => l.person.i === x.i);
  return (
    '<div class="row">' +
    btn(
      follow ? "user-minus" : "user-plus",
      follow ? "Unfollow" : "Follow",
      `membership(${JSON.stringify(follow?.id ?? x.i)},'${follow ? "remove" : "follow"}',${JSON.stringify(x.i)})`,
      "outline",
    ) +
    "</div>"
  );
}
async function profile(i) {
  let x = [
    ...d.posts.flatMap((p) => [p.person, ...p.comments.map((c) => c.person)]),
    ...(d.network || []).map((r) => r.person),
    ...(d.self?.followers || []),
    ...memberMatches,
    d.self,
  ].find((x) => x?.i === i);
  if (!x) return toast("Profile unavailable");
  if (dlg.open) closeBox();
  location.assign(
    i === d.me ? "/profile" : "/members/" + encodeURIComponent(x.handle),
  );
}
function draw() {
  drawRail();
  if (typeof renderAccountPage === "function") renderAccountPage();
  if (typeof checkBadges === "function") checkBadges();
  $("#account").innerHTML =
    btn("search", "", "openSearch()", "", "Search") +
    btn(
      "bell",
      d.self &&
        preferences().indicator !== false &&
        d.self.notes.some((n) => n.unread)
        ? "•"
        : "",
      "gate(notes)",
      "",
      "Notifications",
    ) +
    (d.self ? "" : btn("", "Sign in", "login()", "outline"));
  document.querySelectorAll("[data-post]").forEach((b) => (b.disabled = false));
  $("#feedback").disabled = false;
  if (!$("#query")) {
    icons();
    return;
  }
  $("#q").value = $("#query").value;
  searchProfiles($("#query").value);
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
      (!openState || (p.status === "Solved") === (openState === "solved")) &&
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
  // Under Trending, problems a tool could solve come first.
  const first = (p) => (mode === "Trending" && p.tool ? 1 : 0);
  rows.sort((a, b) => first(b) - first(a) || rank(b) - rank(a));
  discovery(pub, rows);
  $("#active").innerHTML = Object.keys(filters).length
    ? '<div class="row">' +
      Object.entries(filters)
        .map(([k, v]) =>
          btn(
            "x",
            esc(k === "days" ? v + " days" : v),
            `delete filters['${k}'];draw()`,
            "active",
          ),
        )
        .join("") +
      btn("", "Clear all", "filters={};draw()") +
      "</div>"
    : "";
  const listHtml =
    !pub.length && mode !== "Saved" && !q && !Object.keys(filters).length
      ? '<article class="welcome">' +
        icon("lightbulb") +
        "<h2>What problem keeps coming up?</h2><p>Describe what happened, who it affects and what you’ve tried. You can share it anonymously.</p>" +
        btn("plus", "Share the first problem", "startPost()", "primary") +
        "</article>"
      : rows.slice(0, limit).map(tile).join("") ||
        "<article><h3>No problems here yet</h3>" +
          btn("compass", "Explore all problems", "reset()") +
          "</article>";
  drawComposer();
  keepPlace(() => {
    $("#list").innerHTML = listHtml;
    icons();
  });
  $("#states").innerHTML = [
    ["", "All"],
    ["open", "Open"],
    ["solved", "Solved"],
  ]
    .map(([value, label]) =>
      btn(
        "",
        label,
        `openState='${value}';draw()`,
        openState === value ? "on" : "",
      ),
    )
    .join("");
  [...$("#states").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", openState === ["", "open", "solved"][i]),
  );
  $("#chips").classList.toggle("all", expanded);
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
  openState = "";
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
// Like a likes list: a short line naming who, which opens everyone.
function credits(p) {
  const line = (kind, label, list = [], total = list.length) => {
    if (!list.length) return "";
    const more = total - 1;
    return btn(
      "",
      label +
        " " +
        esc(list[list.length - 1].name) +
        (more > 0 ? " and " + more + (more > 1 ? " others" : " other") : ""),
      `people('${p.id}','${kind}')`,
      "credit",
    );
  };
  const out =
    line("solvers", "Solved by", p.solvers) +
    line("faced", "Faced by", p.faced, p.score + p.counts.face);
  return out && '<div class="credits">' + out + "</div>";
}
function people(id, kind) {
  const p = post(id),
    list = p[kind],
    unnamed =
      kind === "faced" ? p.score + p.counts.face - list.length : 0;
  modal(
    kind === "faced" ? "Who faces this too" : "Who solved this",
    [...list]
      .reverse()
      .map((x) => '<div class="item">' + person(x) + "</div>")
      .join("") +
      (unnamed > 0 ? "<p>And " + unnamed + " more.</p>" : ""),
  );
  icons();
}
async function solve(id, full = true) {
  const adding = !post(id).solved;
  await api({ op: "solve", id, remove: !adding });
  if (full) detail(id);
  if (adding) toast("Added to your Solved tab. Your name shows on this problem.");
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
  return `<article data-id="${esc(p.id)}"><div class="meta">${byline(p)}${age(p)} ${space}${stateTag(p)}${act("save", "bookmark", "", "Save problem")}</div>
<h2><a href="/problems/${p.id}" onclick="event.preventDefault();${go}">${esc(p.title)}</a></h2><p class="${full ? "" : "clip"}">${esc(p.body)}</p><div class="row"><span style="${color(p.category)}">${btn("", esc(p.category), `closeBox();category(${JSON.stringify(p.category)})`, "tag category")}</span>${p.tags.map(tag).join("")}${esc(p.location)}</div>
${credits(p)}<div class="actions">${act("face", "hand", "<b>" + (p.score + p.counts.face) + "</b><span> I face this too</span>", "I face this too")}${btn("message-circle", p.comments.length + "<span> Comments</span>", go, "", "Discussion")}${space}${p.anon ? "" : act("follow", "bell", p.active.includes("follow") ? "Following problem" : "Follow problem", "Follow problem")}${btn("share-2", "", `share('${p.id}')`, "", "Share link")}${btn("ellipsis", "", `options('${p.id}')`, "", "More actions")}</div></article>`;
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
  const adding = !post(id)?.active.includes(kind);
  await api({ op: "react", id, kind, remove: !adding });
  if (full) detail(id);
  if (kind === "face" && adding) burst(id);
}
// "I face this too" is the product's signature gesture: the hand waves, a ring leaves the button and the count bumps.
function burst(id) {
  document.querySelectorAll(`article[data-id="${CSS.escape(id)}"] button[aria-label="I face this too"]`).forEach((b) => {
    b.classList.remove("burst");
    void b.offsetWidth; // restart the animation if it is pressed again
    b.classList.add("burst");
    setTimeout(() => b.classList.remove("burst"), 1100);
  });
}
function options(id) {
  const p = post(id),
    inFeed = !!$("#view-home"),
    act = (i, t, f, on) => btn(i, t, "closeBox();" + f, "cat " + active(on));
  modal(
    "Problem actions",
    (inFeed
      ? btn("book-open", "Open full page", `expandProblem('${id}')`, "cat")
      : btn("book-open", "Open discussion", `detail('${id}')`, "cat")) +
      (inFeed
        ? act(
            "flame",
            "Needs attention · " + p.counts.urgent,
            `gate(()=>react('${id}','urgent',false))`,
            p.active.includes("urgent"),
          ) +
          (d.solving && !(p.owner && p.anon)
            ? act(
                "circle-check",
                p.solved ? "You solved this" : "I solved this",
                `gate(()=>solve('${id}',false))`,
                p.solved,
              )
            : "") +
          (p.anon
            ? ""
            : act(
                "bell",
                p.active.includes("follow")
                  ? "Following problem"
                  : "Follow problem",
                `gate(()=>react('${id}','follow',false))`,
                p.active.includes("follow"),
              ))
        : "") +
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
  modal(
    "Problem",
    card(p, true) +
      '<div class="row">' +
      (p.owner
        ? btn("pencil", "Edit problem", `edit('${id}')`, "primary")
        : "") +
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
      (d.solving && !(p.owner && p.anon)
        ? btn(
            "circle-check",
            p.solved ? "You solved this" : "I solved this",
            `gate(()=>solve('${id}'))`,
            active(p.solved),
          )
        : "") +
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
        maybeAskFeedback("comment");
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
  if (parent) dlg.querySelector("textarea").focus();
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
      if (!id || p.draft) maybeAskFeedback("problem");
    },
  );
  const form = dlg.querySelector("form");
  form.elements.category.required = true;
  wireEditor(draftKey, p.anon);
  window.saveDraft = async () => {
    if (!form.reportValidity()) return;
    await api({
      ...Object.fromEntries(new FormData(form)),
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
        : "This permanently removes the problem and its comments.") +
      " This cannot be undone.</p>" +
      btn("", "Cancel", "", "outline"),
    "Delete " + item,
    async () => {
      const form = panel.querySelector("form"),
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
// Following and followers open as a pop-up list; finding new people happens in the search.
function openPeople(kind) {
  const list =
    kind === "following"
      ? d.network?.map((l) => l.person)
      : d.self.followers;
  modal(
    kind === "following" ? "Following" : "Followers",
    !list
      ? `<p>${kind === "following" ? "Following" : "Follower"} list unavailable.</p>`
      : list.map((x) => person(x)).join("") ||
          (kind === "following"
            ? "<p>You are not following anyone yet. Use the search to find people.</p>"
            : "<p>No followers yet.</p>"),
  );
}
// Common search: people and similar problems, side by side, from any page.
const smallWords = new Set(
  "a an and are can do for from how i in is it my no not of on or the their to with".split(
    " ",
  ),
);
function similarProblems(text) {
  const words = (s) =>
    (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
      .filter((w) => w.length > 1 && !smallWords.has(w))
      .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  const wanted = [...new Set(words(text))];
  return d.posts
    .filter((p) => !p.draft)
    .map((p) => {
      const fields = [
        [words(p.title), 4],
        [words(p.category + " " + p.tags.join(" ")), 2],
        [words(p.body), 1],
      ];
      const score = wanted.reduce(
        (sum, w) =>
          sum +
          Math.max(
            0,
            ...fields.map(([list, weight]) =>
              list.some((x) => x.startsWith(w)) ? weight : 0,
            ),
          ),
        0,
      );
      return { p, score };
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score || b.p.time - a.p.time)
    .slice(0, 8)
    .map((x) => x.p);
}
function openSearch(start = "") {
  if (!d) return;
  modal(
    "Search",
    `<label class="search"><input id="finder" type="search" autocomplete="off" placeholder="Search problems or people" aria-label="Search problems or people" value="${esc(start)}"></label><div id="finder-people"></div><div id="finder-problems"></div>`,
  );
  const input = $("#finder"),
    people = $("#finder-people"),
    problems = $("#finder-problems");
  let timer;
  const run = () => {
    const q = input.value.trim();
    clearTimeout(timer);
    if (!q) {
      people.innerHTML = "";
      problems.innerHTML =
        '<p class="muted">Type a problem, a topic or a name.</p>';
      return;
    }
    const found = similarProblems(q);
    problems.innerHTML =
      "<h3>Problems</h3>" +
      (found
        .map((p) =>
          btn(
            "",
            `<span><b>${esc(p.title)}</b><small>${esc(p.category)}</small></span>`,
            `closeBox();detail('${p.id}')`,
            "member-hit",
          ),
        )
        .join("") || '<p class="muted">No similar problems yet.</p>');
    people.innerHTML = '<h3>People</h3><p class="muted">Searching…</p>';
    timer = setTimeout(async () => {
      let html;
      try {
        const { members } = await request({ op: "searchMembers", q });
        memberMatches = members;
        html =
          members
            .map((x) =>
              btn(
                "",
                avatar(x) +
                  `<span><b>${esc(x.name)}</b><small>@${esc(x.handle)}</small></span>`,
                `profile(${JSON.stringify(x.i)})`,
                "member-hit",
              ),
            )
            .join("") || '<p class="muted">No matching people.</p>';
      } catch {
        html = '<p class="muted">People search is unavailable.</p>';
      }
      if (input.isConnected && input.value.trim() === q)
        people.innerHTML = "<h3>People</h3>" + html;
    }, 300);
  };
  input.oninput = run;
  input.onkeydown = (e) => {
    if (e.key === "Enter") e.preventDefault();
  };
  run();
  input.focus();
}
function notes() {
  const unread = !d.demo && d.self.notes.some((n) => n.unread);
  const manual = preferences().autoRead === false;
  if (unread && !manual) api({ op: "read" });
  modal(
    "Notifications",
    (unread && manual
      ? btn(
          "check-check",
          "Mark all as read",
          "api({op:'read'}).then(notes)",
          "outline",
        )
      : "") +
      d.self.notes
        .map((n) =>
          btn(
            "bell",
            esc(n.text + (n.title ? " · " + n.title : "")),
            !n.id ? "dashboard()" : `detail('${n.id}')`,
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
    "Badges",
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
if (localStorage.theme)
  document.documentElement.dataset.theme = localStorage.theme;
icons();
