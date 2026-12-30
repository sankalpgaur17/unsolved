// Website notifications: the list behind the bell, and a small pop-up for new ones while a page is open.
const noteIcons = {
  new_follower: "user-plus",
  problem_faced: "hand",
  want_to_solve: "hammer",
  problem_solved: "circle-check",
  new_comment: "message-circle",
  comment_reply: "reply",
  badge_unlocked: "award",
};
const NOTE_EVERY = 30000;
const noteTitle = (n) => {
  const t = n.title || post(n.id)?.title;
  return t && !n.text.includes(t) ? t : "";
};
const noteBody = (n) =>
  `<span><b>${esc(n.text)}</b>${noteTitle(n) ? `<span class="note-on">${esc(noteTitle(n))}</span>` : ""}${n.time ? `<small>${age(n)}</small>` : ""}</span>`;
const hasNew = () =>
  !!d.self &&
  preferences().indicator !== false &&
  d.self.notes.some((n) => n.unread);
function bellButton() {
  return btn(
    "bell",
    hasNew() ? '<b class="dot">•</b>' : "",
    "gate(notes)",
    "bell",
    "Notifications",
  );
}
function drawBell() {
  $("#alerts").classList.toggle("new", hasNew());
  const old = $("#account .bell");
  if (!old) return;
  old.outerHTML = bellButton();
  icons();
}
function notes() {
  const unread = d.self.notes.some((n) => n.unread),
    manual = preferences().autoRead === false;
  if (tray) tray.replaceChildren();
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
        .slice(0, 50)
        .map((n) =>
          btn(
            noteIcons[n.type] || "bell",
            noteBody(n),
            `openNote(${JSON.stringify(n.nid)})`,
            "cat note" + (n.unread ? " unread" : ""),
            n.text + (noteTitle(n) ? ": " + noteTitle(n) : ""),
          ),
        )
        .join("") || "<p>You’re all caught up.</p>",
  );
  if (unread && !manual) api({ op: "read" }).catch(() => {});
}
// Marks it as read, which also loads the newest comments, then goes to what it is about.
async function openNote(nid) {
  try {
    await api({ op: "read", nid });
  } catch {
    return;
  }
  const n = d.self?.notes.find((x) => x.nid === nid);
  if (!n) return;
  if (n.type === "new_follower" && n.handle)
    return location.assign("/members/" + encodeURIComponent(n.handle));
  if (!n.id) return dashboard();
  if (post(n.id)) return detail(n.id);
  toast("This problem is no longer available.");
}
let tray;
function popNote(html, open) {
  if (!tray) {
    tray = document.createElement("div");
    tray.id = "note-tray";
    tray.dataset.clarityMask = "true";
    tray.setAttribute("role", "status");
    dlg.addEventListener("close", () => document.body.append(tray));
  }
  (dlg.open ? dlg : document.body).append(tray);
  const header = $("header"),
    box = header.getBoundingClientRect(),
    z = box.width / header.offsetWidth || 1;
  tray.style.top = Math.max(0, box.bottom) / z + 12 + "px";
  const el = document.createElement("div");
  el.className = "note-pop";
  el.innerHTML = `<button type="button" class="note-go">${html}</button><button type="button" class="x" aria-label="Dismiss">×</button>`;
  let timer;
  const wait = () => (timer = setTimeout(() => el.remove(), 7000)),
    hold = () => clearTimeout(timer);
  el.onmouseenter = el.onfocusin = hold;
  el.onmouseleave = () => {
    hold();
    wait();
  };
  el.querySelector(".x").onclick = () => el.remove();
  el.querySelector(".note-go").onclick = () => {
    el.remove();
    open();
  };
  tray.append(el);
  icons();
  wait();
}
// Shows what arrived since the last look. The time of the newest one shown is kept in this browser.
function showNotices() {
  if (!d?.self || document.hidden) return;
  const key = "unsolved-noted:" + d.me,
    newest = Math.max(0, ...d.self.notes.map((n) => n.time || 0));
  let seen;
  try {
    seen = localStorage.getItem(key);
    if (seen === null || newest > +seen) localStorage.setItem(key, newest);
  } catch {
    return;
  }
  if (seen === null || preferences().popups === false) return;
  const fresh = d.self.notes.filter((n) => n.unread && n.time > +seen);
  if (fresh.length > 3)
    return popNote(
      icon("bell") + `<span><b>${fresh.length} new notifications</b></span>`,
      notes,
    );
  for (const n of fresh.reverse())
    popNote(icon(noteIcons[n.type] || "bell") + noteBody(n), () =>
      openNote(n.nid),
    );
}
let checking = false;
async function checkNotices() {
  if (checking || document.hidden || !d?.self) return;
  checking = true;
  const me = d.me;
  try {
    const r = await fetch("/api", {
      signal: AbortSignal.timeout(15000),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(tabSession ? { "X-Unsolved-Session": tabSession } : {}),
      },
      body: JSON.stringify({ op: "notes" }),
    });
    const { notes: rows } = await r.json();
    if (!rows || d.me !== me || !d.self) return;
    const known = new Map(d.self.notes.map((n) => [n.nid, n])),
      latest = new Set(rows.map((n) => n.nid));
    d.self.notes = [
      ...rows.map((n) => ({ ...known.get(n.nid), ...n })),
      ...d.self.notes.filter((n) => !latest.has(n.nid)),
    ];
    drawBell();
    showNotices();
  } catch {
    // Offline or busy: the next check tries again.
  } finally {
    checking = false;
  }
}
setInterval(checkNotices, NOTE_EVERY);
document.addEventListener("visibilitychange", checkNotices);
