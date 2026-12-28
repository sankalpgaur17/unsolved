function preferences() {
  try {
    return JSON.parse(localStorage.getItem("account:" + d.me) || "{}") || {};
  } catch {
    return {};
  }
}
// A sidebar link to an account page; the current page is marked for assistive tech and styling.
function navLink(symbol, title, href) {
  return `<a class="rail-link" href="${href}" title="${title}"${location.pathname === href ? ' aria-current="page"' : ""}>${icon(symbol)}<span class="lbl">${title}</span></a>`;
}
function railContent() {
  const u = d.self;
  const stat = (n, label, href) =>
    `<a class="rail-stat" href="${href}" aria-label="${label}"${location.pathname === href ? ' aria-current="page"' : ""}><b>${n ?? "—"}</b> ${label}</a>`;
  return (
    '<div class="rail-content"><a class="rail-user" href="/profile">' +
    avatar(u) +
    "<div><strong>" +
    esc(u.name) +
    "</strong><small>@" +
    esc(u.handle) +
    '</small></div></a><div class="rail-counts">' +
    stat(d.network?.length, "Following", "/following") +
    stat(u.followers?.length, "Followers", "/followers") +
    '</div><div class="rail-nav">' +
    navLink("user-round", "Profile", "/profile") +
    navLink("files", "My problems", "/my-problems") +
    navLink("messages-square", "Discussions", "/discussions") +
    navLink("award", "Badges", "/badges") +
    navLink("settings", "Settings", "/settings") +
    (d.admin ? navLink("chart-column", "Admin", "/admin") : "") +
    "</div>" +
    '<div class="rail-nav rail-extra">' +
    `<a class="rail-link" href="/#problems">${icon("layout-grid")}<span class="lbl">Problems</span></a>` +
    `<a class="rail-link" href="/how-it-works">${icon("circle-help")}<span class="lbl">How it works</span></a>` +
    `<a class="rail-link" href="/about">${icon("info")}<span class="lbl">About</span></a>` +
    `<button class="rail-link" onclick="theme();drawRail()">${icon("moon")}<span class="lbl">${getComputedStyle(document.documentElement).colorScheme === "dark" ? "Light mode" : "Dark mode"}</span></button>` +
    "</div>" +
    `<button class="rail-link" title="Sign out" onclick="signOutAccount()">${icon("log-out")}<span class="lbl">Sign out</span></button>` +
    "</div>"
  );
}
// Sidebar: opened by the profile button. From 900px it is a column beside the page and stays as you left it;
// on phones it slides over the page and closes again when you tap outside.
const wideRail = () => matchMedia("(min-width: 900px)").matches;
let railDrawer = false;
function railIsOpen() {
  if (!wideRail()) return railDrawer;
  let saved;
  try {
    saved = localStorage.getItem("unsolved-rail");
  } catch {}
  return saved ? saved === "open" : matchMedia("(min-width: 1240px)").matches;
}
function syncRail() {
  const open = !!d?.self && railIsOpen(),
    t = $("#rail-toggle");
  document.body.toggleAttribute("data-rail-open", open);
  document.body.style.setProperty(
    "--head",
    $("header").getBoundingClientRect().height + "px",
  );
  t.setAttribute("aria-expanded", String(open));
  t.setAttribute("aria-label", open ? "Hide sidebar" : "Show sidebar");
  t.title = t.getAttribute("aria-label");
}
function toggleRail(open = !railIsOpen()) {
  if (wideRail()) {
    try {
      localStorage.setItem("unsolved-rail", open ? "open" : "min");
    } catch {}
  } else railDrawer = open;
  syncRail();
}
function drawRail() {
  const rail = $("#sidebar"),
    t = $("#rail-toggle");
  rail.hidden = t.hidden = !d.self;
  t.innerHTML = d.self ? avatar(d.self) : "";
  rail.innerHTML = d.self ? `<div id="rail-body">${railContent()}</div>` : "";
  syncRail();
  // Remembered for this tab so the next page can show the sidebar at once (see app/layout.tsx).
  try {
    if (d.self)
      sessionStorage.setItem(
        "unsolved-rail-html",
        JSON.stringify([t.innerHTML, rail.innerHTML]),
      );
    else sessionStorage.removeItem("unsolved-rail-html");
  } catch {}
}
$("#rail-toggle").onclick = () => toggleRail();
matchMedia("(min-width: 900px)").addEventListener("change", () => {
  railDrawer = false;
  if (d) syncRail();
});
const drawerOpen = () => !wideRail() && railDrawer;
document.addEventListener(
  "click",
  (e) => {
    if (!drawerOpen() || e.target.closest("#sidebar, #rail-toggle, dialog"))
      return;
    e.preventDefault();
    e.stopPropagation();
    toggleRail(false);
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && drawerOpen()) toggleRail(false);
});
async function signOutAccount() {
  const release = busy(clicked);
  try {
    await api({ op: "logout" });
    foundMember = null;
    if (dlg.open) closeBox();
    reset();
  } finally {
    release();
  }
}
function followersPanel() {
  const people = d.self.followers;
  modal(
    "Followers",
    !people
      ? "<p>Follower list unavailable.</p>"
      : people.map((x) => person(x)).join("") || "<p>No followers yet.</p>",
  );
}
function myProblems() {
  const mine = d.posts.filter((p) => p.owner);
  const group = (title, list) =>
    "<h3>" + title + " · " + list.length + "</h3>" + links(list);
  modal(
    "My problems",
    btn("plus", "Post a problem", "edit()", "primary") +
      group(
        "Published",
        mine.filter((p) => !p.draft),
      ) +
      group(
        "Drafts",
        mine.filter((p) => p.draft),
      ) +
      group(
        "Followed problems",
        d.posts.filter((p) => p.active.includes("follow")),
      ),
  );
}
function myDiscussions() {
  const threads = d.posts.filter(
    (p) =>
      !p.draft &&
      ((p.owner && p.comments.length) || p.comments.some((c) => c.mine)),
  );
  modal(
    "Discussions",
    threads
      .map((p) => {
        const mine = p.comments.filter((c) => c.mine);
        return (
          '<div class="item thread">' +
          btn("message-circle", esc(p.title), `detail('${p.id}')`, "cat") +
          "<small>" +
          p.comments.length +
          " comments" +
          (p.owner ? " · Your problem" : "") +
          "</small>" +
          mine
            .map(
              (c) =>
                "<p><b>" +
                (c.parent ? "Your reply" : "Your comment") +
                "</b> " +
                esc(c.text) +
                "</p>",
            )
            .join("") +
          "</div>"
        );
      })
      .join("") ||
      "<p>Discussions you join and replies on your problems will appear here.</p>",
  );
}
function settings() {
  const pref = preferences();
  modal(
    "Settings",
    "<h3>General</h3>" +
      select(
        "appearance",
        "Appearance",
        ["System", "Light", "Dark"],
        localStorage.theme === "dark"
          ? "Dark"
          : localStorage.theme === "light"
            ? "Light"
            : "System",
      ) +
      check("stopSlides", "Pause carousel by default", pref.stopSlides) +
      "<h3>Notifications</h3>" +
      check(
        "indicator",
        "Show an unread dot on the bell",
        pref.indicator !== false,
      ) +
      check(
        "autoRead",
        "Mark all as read when opening notifications",
        pref.autoRead !== false,
      ) +
      "<small>These settings apply in this browser. Appearance applies to everyone using this browser.</small>",
    "Save settings",
    (a) => {
      localStorage.setItem(
        "account:" + d.me,
        JSON.stringify({
          stopSlides: !!a.stopSlides,
          indicator: !!a.indicator,
          autoRead: !!a.autoRead,
        }),
      );
      if (a.appearance === "System") {
        localStorage.removeItem("theme");
        delete document.documentElement.dataset.theme;
      } else
        document.documentElement.dataset.theme = localStorage.theme =
          a.appearance.toLowerCase();
      heroData = null;
      draw();
      closeBox();
      toast("Settings saved");
    },
  );
}
async function smallPortrait(file) {
  if (
    !file ||
    file.size > 10000000 ||
    !/^image\/(png|jpeg|webp)$/.test(file.type)
  )
    throw Error("Choose a JPG, PNG or WebP up to 10 MB.");
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw Error("This image could not be opened.");
  const canvas = document.createElement("canvas"),
    side = Math.min(image.width, image.height);
  canvas.width = canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 160, 160);
  ctx.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    160,
    160,
  );
  image.close();
  for (const quality of [0.86, 0.7, 0.5, 0.35]) {
    const src = canvas.toDataURL("image/jpeg", quality);
    if (src.length < 16000) return src;
  }
  throw Error("Please choose a simpler photo.");
}
function socialName(value, k) {
  const v = value.trim().replace(/^@/, "");
  if (!v) return "";
  const path = v
    .replace(
      k === "X"
        ? /^(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\//i
        : /^(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\//i,
      "",
    )
    .split(/[?#]/)[0]
    .replace(/\/$/, "");
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(path))
    throw Error("Check your " + k + " username or profile link.");
  return path;
}
function editAccount() {
  const u = d.self;
  let photo = u.photo || null;
  const social = (k) =>
    '<div class="social-edit">' +
    field(
      k,
      k === "X" ? "X" : "LinkedIn",
      u.contacts[k]?.value,
      'placeholder="Username or profile URL"',
    ) +
    select(
      k + "level",
      "Visible to",
      levels,
      levels[u.contacts[k]?.level || 0],
    ) +
    "</div>";
  modal(
    "Edit profile",
    (u.extended
      ? '<div class="photo-editor"><span id="portrait">' +
        avatar(u) +
        '</span><label class="btn">Change photo<input id="photo-file" type="file" accept="image/png,image/jpeg,image/webp"></label>' +
        btn("trash-2", "Remove", "", "outline", "Remove photo") +
        "</div>"
      : "<small>Photo and profession are unavailable until the profile update is enabled.</small>") +
      field("name", "Name", u.name, "required maxlength=80") +
      field(
        "handle",
        "Username",
        u.handle,
        'required pattern="[a-zA-Z0-9_]{3,25}" maxlength=25',
      ) +
      "<label>Email · " +
      (u.verifiedEmail ? "Verified" : "Unavailable") +
      '<input readonly value="' +
      esc(u.verifiedEmail || "") +
      '"><small>Only you can see this email.</small></label>' +
      (u.extended
        ? field("profession", "Profession", u.profession, "maxlength=100")
        : "") +
      '<label>Bio<textarea maxlength="200" name="bio">' +
      esc(u.bio) +
      "</textarea></label><h3>Social profiles</h3>" +
      social("X") +
      social("LinkedIn"),
    "Save changes",
    async (a) => {
      for (const k of ["X", "LinkedIn"]) {
        a[k] = socialName(a[k], k);
        a[k + "level"] = levels.indexOf(a[k + "level"]);
      }
      if (u.extended && photo !== (u.photo || null)) a.photo = photo;
      await api({ ...a, op: "profile" });
      closeBox();
      toast("Profile saved");
    },
  );
  if (!u.extended) return;
  const input = $("#photo-file"),
    preview = $("#portrait"),
    remove = $('button[aria-label="Remove photo"]'),
    root = panelEl(),
    submit = root.querySelector("button.primary");
  const render = () => {
    preview.innerHTML = avatar({ ...u, photo, pic: null });
    remove.hidden = !photo;
  };
  remove.hidden = !photo;
  remove.onclick = () => {
    photo = null;
    input.value = "";
    render();
  };
  input.onchange = async () => {
    if (!input.files[0]) return;
    const error = root.querySelector(".error");
    error.textContent = "";
    submit.disabled = remove.disabled = input.disabled = true;
    try {
      photo = await smallPortrait(input.files[0]);
      render();
    } catch (e) {
      error.textContent = e.message;
    } finally {
      submit.disabled = remove.disabled = input.disabled = false;
    }
  };
}
let memberMatches = [],
  searchTimer,
  previousSearch;
function searchProfiles(raw) {
  const q = raw.trim().toLowerCase(),
    host = $("#profile-results");
  if (!host || previousSearch === q) return;
  previousSearch = q;
  clearTimeout(searchTimer);
  memberMatches = [];
  host.replaceChildren();
  if (!q || q.startsWith("#")) return;
  searchTimer = setTimeout(async () => {
    try {
      const { members } = await request({ op: "searchMembers", q });
      if (previousSearch !== q) return;
      memberMatches = members;
      if (!members.length) {
        if (q.startsWith("@")) host.textContent = "No matching profiles.";
        return;
      }
      host.innerHTML =
        "<h3>Profiles</h3><div class='result-people'>" +
        members
          .map((x) =>
            btn(
              "",
              avatar(x) +
                "<span><b>" +
                esc(x.name) +
                "</b><small>@" +
                esc(x.handle) +
                "</small></span>",
              `profile(${JSON.stringify(x.i)})`,
              "member-hit",
            ),
          )
          .join("") +
        "</div>";
    } catch {
      if (previousSearch === q)
        host.textContent = "Profile search unavailable.";
    }
  }, 300);
}
