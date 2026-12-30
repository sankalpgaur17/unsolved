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
// lib/frame.ts holds the same sidebar for a visitor who is not signed in.
function railContent() {
  const u = d.self,
    dark = getComputedStyle(document.documentElement).colorScheme === "dark",
    info =
      navLink("circle-help", "How it works", "/how-it-works") +
      navLink("info", "About", "/about"),
    action = (symbol, title, f) =>
      `<button type="button" class="rail-link" title="${title}" onclick="${f}">${icon(symbol)}<span class="lbl">${title}</span></button>`,
    shade = action(
      dark ? "sun" : "moon",
      dark ? "Light mode" : "Dark mode",
      "theme()",
    );
  return (
    // The first two rows show on phones only, where the menu covers the top bar.
    `<div class="rail-head"><a class="brand" href="/">${logo}onsolved</a><button type="button" class="ib" aria-label="Close menu" onclick="toggleRail(false)">${icon("x")}</button></div>` +
    (u
      ? `<a class="rail-user" href="/profile">${avatar(u)}<span><strong>${esc(u.name)}</strong><small>@${esc(u.handle)}</small></span></a>`
      : "") +
    '<div class="rail-nav">' +
    navLink("house", "Home", "/") +
    (d.solvedbox ? navLink("package-open", "Solvedbox", "/solvedbox") : "") +
    (u
      ? navLink("user-round", "Profile", "/profile") +
        navLink("messages-square", "Discussions", "/discussions") +
        navLink("files", "My problems", "/my-problems") +
        navLink("bookmark", "Saved", "/saved") +
        navLink("award", "Badges", "/badges")
      : info) +
    "</div>" +
    (u
      ? ""
      : `<div class="rail-join"><p>Sign in to follow people, save problems and get replies.</p>${btn("", "Sign in", "login()", "outline")}</div>`) +
    '<div class="rail-nav">' +
    (u
      ? info +
        navLink("settings", "Settings", "/settings") +
        (d.admin ? navLink("chart-column", "Admin", "/admin") : "") +
        shade +
        action("log-out", "Sign out", "signOutAccount()")
      : shade) +
    "</div>"
  );
}
// Sidebar: beside the page from 761px, full or as a strip of icons, and it stays as you left it.
// On phones the menu button slides it over the whole page.
const wideRail = () => matchMedia("(min-width: 761px)").matches;
let railDrawer = false;
function railIsOpen() {
  if (!wideRail()) return railDrawer;
  let saved;
  try {
    saved = localStorage.getItem("unsolved-rail");
  } catch {}
  return saved ? saved === "open" : matchMedia("(min-width: 1000px)").matches;
}
function syncRail() {
  const open = railIsOpen(),
    t = $("#rail-toggle");
  document.body.toggleAttribute("data-rail-open", open);
  t.setAttribute("aria-expanded", String(open));
  t.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  t.title = t.getAttribute("aria-label");
  // Nothing behind the open menu can be reached on a phone.
  document
    .querySelectorAll("body > :is(header, main, footer, #tabbar)")
    .forEach((el) => (el.inert = drawerOpen()));
}
function toggleRail(open = !railIsOpen()) {
  if (wideRail()) {
    try {
      localStorage.setItem("unsolved-rail", open ? "open" : "min");
    } catch {}
    return syncRail();
  }
  railDrawer = open;
  syncRail();
  (open ? $("#sidebar .rail-head button") : $("#rail-toggle"))?.focus();
}
function drawRail() {
  $("#sidebar").innerHTML = railContent();
  document.body.toggleAttribute("data-self", !!d.self);
  syncRail();
}
// Remembered in this browser so the next page can show the member's menu at once (see lib/frame.ts).
function rememberFrame() {
  try {
    if (d.self)
      localStorage.setItem(
        "onsolved-frame",
        js([$("#sidebar").innerHTML, $("#account").innerHTML]),
      );
    else localStorage.removeItem("onsolved-frame");
  } catch {}
}
$("#rail-toggle").onclick = () => toggleRail();
$("#alerts").onclick = () => d && gate(notes);
matchMedia("(min-width: 761px)").addEventListener("change", () => {
  railDrawer = false;
  syncRail();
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
// Home and the logo, pressed on the home page: back to the top with everything cleared.
document.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || !d) return;
  if (!$("#view-home") || !e.target.closest('a[href="/"]')) return;
  e.preventDefault();
  if (drawerOpen()) toggleRail(false);
  reset();
  scrollTo({ top: 0, behavior: "instant" });
});
async function signOutAccount() {
  const release = busy(clicked);
  try {
    skipSignIn();
    await api({ op: "logout" });
    if (dlg.open) closeBox();
    reset();
  } finally {
    release();
  }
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
      "<h3>Notifications</h3>" +
      check(
        "indicator",
        "Show an unread dot on the bell",
        pref.indicator !== false,
      ) +
      check(
        "popups",
        "Show a pop-up when something new arrives",
        pref.popups !== false,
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
          indicator: !!a.indicator,
          popups: !!a.popups,
          autoRead: !!a.autoRead,
        }),
      );
      if (a.appearance === "System") {
        localStorage.removeItem("theme");
        delete document.documentElement.dataset.theme;
      } else
        document.documentElement.dataset.theme = localStorage.theme =
          a.appearance.toLowerCase();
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
        "<h3>People</h3><div class='result-people'>" +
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
