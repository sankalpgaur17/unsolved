// Badges: model, artwork, page, celebration. Badges come from d.milestones (name, category, threshold) and d.self.badges.
const BADGE_TIERS = ["bronze", "silver", "gold", "plat"];
const BADGE_GLOW = {
  bronze: "#e2a574",
  silver: "#dfe5ee",
  gold: "#f1cf7a",
  plat: "#a5d3f7",
  obs: "#c3b4ff",
};
const BADGE_KINDS = {
  contributor: {
    unit: "PROBLEMS",
    icons: ["footprints", "search", "compass", "map"],
    rule: (n) => "Post " + n + " public problem" + (n === 1 ? "" : "s"),
  },
  community: {
    unit: "COMMENTS",
    icons: ["hand", "message-circle", "landmark", "award"],
    rule: (n) => "Write " + n + " comment" + (n === 1 ? "" : "s"),
  },
  special: {
    unit: "SPECIAL",
    icons: ["star"],
    rule: () => "Special badge",
  },
  other: {
    unit: "FACED IT",
    icons: ["music", "users", "flame", "award"],
    rule: (n) =>
      n + " " + (n === 1 ? "person faces" : "people face") + " your problems",
  },
};
const badgeKind = (c) => BADGE_KINDS[c] || BADGE_KINDS.other;
function badgeModel() {
  const mine = d.posts.filter((p) => p.owner && !p.draft),
    comments = d.posts.flatMap((p) => p.comments).filter((c) => c.mine).length,
    faced = Math.max(
      0,
      ...mine.map((p) => p.counts.face - (p.active.includes("face") ? 1 : 0)),
    );
  const list = d.milestones || [
    { name: "First Step", threshold: 1, category: "contributor" },
  ];
  const order = (c) =>
    c === "contributor" ? 0 : c === "community" ? 1 : c === "special" ? 3 : 2;
  const rows = [...list].sort(
    (a, b) =>
      order(a.category) - order(b.category) ||
      a.category.localeCompare(b.category) ||
      a.threshold - b.threshold,
  );
  const seen = {};
  return rows.map((m) => {
    const i = (seen[m.category] = (seen[m.category] ?? -1) + 1),
      kind = badgeKind(m.category),
      earned = !!d.self?.badges?.includes(m.name),
      count =
        m.category === "contributor"
          ? mine.length
          : m.category === "community"
            ? comments
            : faced;
    return {
      name: m.name,
      category: m.category,
      threshold: m.threshold,
      tier: m.category === "special" ? "obs" : BADGE_TIERS[Math.min(i, 3)],
      unit: kind.unit,
      icon: kind.icons[Math.min(i, kind.icons.length - 1)],
      rule: kind.rule(m.threshold),
      earned,
      progress: earned ? m.threshold : Math.min(count, m.threshold),
    };
  });
}
function badgeDefs() {
  if (document.getElementById("bdg-defs")) return;
  const stops = {
    bronze: ["#e2a574", "#a8683a", "#6e3f20"],
    silver: ["#f4f6f9", "#a5afbd", "#667180"],
    gold: ["#fbe6a4", "#d4a237", "#8a5f12"],
    plat: ["#d8f3ff", "#7fb2e8", "#3f63a8"],
    obs: ["#e3d9ff", "#9a84f0", "#53409e"],
    off: ["#2d343e", "#1c2129", "#1c2129"],
  };
  const grad = (id, [a, b, c]) =>
    `<linearGradient id="g-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  document.body.insertAdjacentHTML(
    "beforeend",
    '<svg id="bdg-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      Object.entries(stops)
        .map(([k, v]) => grad(k, v))
        .join("") +
      '<linearGradient id="g-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a34"/><stop offset="1" stop-color="#11151b"/></linearGradient></defs></svg>',
  );
}
function badgeLaurel(side, fill) {
  const sx = side === "l" ? -1 : 1;
  let out = "";
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      y = 44 + t * 50,
      x = 56 + sx * (36 - Math.sin(t * Math.PI * 0.5) * 6 - t * 14),
      r = sx * (-35 + t * 70);
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.2" ry="5" transform="rotate(${r.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${fill}"/>`;
  }
  return out;
}
function badgeSvg(b, size = 112) {
  badgeDefs();
  const on = b.earned,
    metal = on ? "url(#g-" + b.tier + ")" : "url(#g-off)",
    glow = on ? BADGE_GLOW[b.tier] : "#3a434f",
    big = String(b.threshold),
    hex = "M56 2 L106 31 V93 L56 122 L6 93 V31 Z",
    hex2 = "M56 10 L99 35 V89 L56 114 L13 89 V35 Z";
  return `<div class="bdg-art${on ? "" : " bdg-locked"}" style="width:${size}px;--g:${glow}" role="img" aria-label="${esc(b.name)}${on ? "" : " (locked)"}"><svg viewBox="0 0 112 124" aria-hidden="true"><path d="${hex}" fill="${metal}"/><path d="${hex2}" fill="url(#g-face)"/><path d="${hex2}" fill="none" stroke="${glow}" stroke-opacity="${on ? 0.35 : 1}"/><g opacity="${on ? 0.9 : 0.5}">${badgeLaurel("l", on ? metal : "#2a313b")}${badgeLaurel("r", on ? metal : "#2a313b")}</g><text x="56" y="72" text-anchor="middle" font-weight="700" font-size="${big.length >= 3 ? 27 : 34}" letter-spacing="-1" fill="${on ? metal : "#3a434f"}">${big}</text><path d="M14 94 H98 L92 104 L98 114 H14 L20 104 Z" fill="${metal}"/><text x="56" y="108" text-anchor="middle" font-weight="700" font-size="8.5" letter-spacing="1.4" fill="${on ? "#14171c" : "#5b6574"}">${b.unit}</text></svg><span class="bdg-ico">${icon(b.icon)}</span><span class="bdg-shine"></span></div>`;
}
const BADGE_TRACKS = {
  contributor: "Post",
  community: "Talk",
  special: "Special",
  other: "Echo",
};
function badgeSheet(i) {
  const b = badgeModel()[i];
  modal(
    b.name,
    '<div class="bdg-sheet">' +
      badgeSvg(b, 160) +
      "<p>" +
      esc(b.rule) +
      '.</p><p class="muted">' +
      (b.earned ? "Earned." : b.progress + " of " + b.threshold + " so far.") +
      "</p></div>",
  );
}
views.badges = (body) => {
  const all = badgeModel(),
    next = all
      .filter((b) => !b.earned && b.category !== "special")
      .sort((a, b) => b.progress / b.threshold - a.progress / a.threshold)[0],
    groups = [];
  all.forEach((b, i) => {
    const key = BADGE_KINDS[b.category] ? b.category : "other";
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, rows: [] }));
    g.rows.push([b, i]);
  });
  body.innerHTML =
    "<h1>Badges</h1>" +
    (next
      ? `<div class="bdg-next"><span class="muted">Next up</span> <b>${esc(next.name)}</b> <span class="muted">${next.progress} of ${next.threshold}</span><div class="bdg-meter"><i style="width:${Math.round((next.progress / next.threshold) * 100)}%"></i></div></div>`
      : "") +
    groups
      .map(
        (g) =>
          `<section class="bdg-group"><h2>${BADGE_TRACKS[g.key]}</h2><div class="bdg-row">` +
          g.rows
            .map(
              ([b, i]) =>
                `<button class="bdg-slot" onclick="badgeSheet(${i})" aria-label="${esc(b.name)}, ${b.earned ? "earned" : b.progress + " of " + b.threshold}">${badgeSvg(b, 88)}<span class="bdg-name">${esc(b.name)}</span><span class="muted bdg-sub">${b.earned ? "Earned" : b.progress + " / " + b.threshold}</span></button>`,
            )
            .join("") +
          "</div></section>",
      )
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
      .join("");
  icons();
};
function badgeChips(names) {
  if (!names.length) return "";
  const model = badgeModel();
  return (
    '<div class="bdg-chips">' +
    names
      .map((n) => {
        const b = model.find((m) => m.name === n);
        return b
          ? `<span class="bdg-chip" title="${esc(n)}">${badgeSvg({ ...b, earned: true }, 48)}</span>`
          : `<span class="tag">${esc(n)}</span>`;
      })
      .join("") +
    "</div>"
  );
}
// Celebration: remember seen badge names per browser; celebrate new ones one at a time.
const badgeKey = () => "unsolved-badges:" + d.me;
let badgeQueue = [],
  badgeBusy = false;
function badgeSeen() {
  try {
    return JSON.parse(localStorage.getItem(badgeKey()));
  } catch {
    return null;
  }
}
function badgeRemember(name) {
  try {
    const list = badgeSeen() || [];
    if (!list.includes(name))
      localStorage.setItem(badgeKey(), JSON.stringify([...list, name]));
  } catch {}
}
function checkBadges() {
  if (!d?.self) return;
  const have = d.self.badges || [],
    seen = badgeSeen();
  if (!seen) {
    try {
      localStorage.setItem(badgeKey(), JSON.stringify(have));
    } catch {}
    return;
  }
  for (const n of have)
    if (!seen.includes(n) && !badgeQueue.includes(n)) badgeQueue.push(n);
  showBadgeQueue();
}
function showBadgeQueue() {
  if (badgeBusy || !badgeQueue.length) return;
  if (dlg.open) return void setTimeout(showBadgeQueue, 1000);
  const name = badgeQueue.shift(),
    b = badgeModel().find((m) => m.name === name) || {
      name,
      category: "other",
      threshold: 1,
      tier: "silver",
      unit: "FACED IT",
      icon: "award",
      rule: "New badge",
    };
  badgeBusy = true;
  celebrate({ ...b, earned: true }, () => {
    badgeRemember(name);
    badgeBusy = false;
    showBadgeQueue();
  });
}
function celebrate(b, done) {
  const box = document.createElement("div");
  box.className = "bdg-celebrate";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "New badge");
  box.innerHTML =
    '<div class="bdg-card"><div class="bdg-stage">' +
    Array.from(
      { length: 10 },
      (_, i) => `<span class="bdg-spark" style="--a:${i * 36}deg"></span>`,
    ).join("") +
    badgeSvg(b, 160) +
    '</div><p class="bdg-label">New badge</p><h2>' +
    esc(b.name) +
    '</h2><p class="muted">' +
    esc(b.rule) +
    '.</p><div class="row bdg-actions"><a class="primary" href="/badges">View badges</a><button class="outline" type="button">Close</button></div></div>';
  const close = () => {
    document.removeEventListener("keydown", onKey);
    box.remove();
    done();
  };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  box.querySelector("button").onclick = close;
  box.querySelector("a").onclick = () => {
    document.removeEventListener("keydown", onKey);
    box.remove();
    badgeRemember(b.name);
    badgeBusy = false;
  };
  document.body.appendChild(box);
  icons();
  box.querySelector("a").focus();
}
