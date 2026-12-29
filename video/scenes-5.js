// ---- Scenes 7-9: the repository, a member profile, and a seeker meeting solvers, then the payoff.
// Scenes hand over with a soft push: the old one slides up, shrinks and blurs while the next rises under a rounded mask.
const OV = 0.45; // scenes stay on stage this long past their cut so the two overlap
const pushIn = (el, p) => {
  el.style.opacity = step(p, 0, 0.5);
  el.style.transform = `translateY(${lerp(170, 0, p)}px) scale(${lerp(0.95, 1, p)})`;
  el.style.filter = p >= 1 ? "none" : `blur(${lerp(10, 0, p)}px)`;
  el.style.clipPath = p >= 1 ? "none" : `inset(0 0 0 0 round ${lerp(70, 0, p)}px)`;
};
const pushOut = (el, p) => {
  el.style.opacity = 1 - p;
  el.style.transform = `translateY(${-110 * p}px) scale(${lerp(1, 0.94, p)})`;
  el.style.filter = p <= 0 ? "none" : `blur(${lerp(0, 8, p)}px)`;
};
// every scene root gets both: in over its first 0.6 s, out from \`out\` on
const pushRoot = (id, u, out) => {
  const el = $("#" + id), pi = ease.out(step(u, 0, 0.6)), po = step(u, out, out + OV, ease.inOut);
  if (po > 0) pushOut(el, po); else pushIn(el, pi);
};
const capBlock = (id, text) =>
  `<div id="${id}" class="abs" style="left:140px;top:930px;width:800px;height:80px;border-radius:16px;background:var(--accent);box-shadow:0 12px 28px rgba(31,78,121,.28);color:#fff;font-size:32px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;line-height:80px;text-align:center;opacity:0">${text}</div>`;
const capDraw = (id, u, exit0) => {
  const cp = step(u, 0.3, 0.9), c = $("#" + id), ex = step(u, exit0, exit0 + 0.5);
  c.style.opacity = cp * (1 - ex);
  c.style.transform = `translateY(${lerp(40, 0, cp) - 30 * ex}px)`;
};
const fade = (el, p, dy = 40) => {
  el.style.opacity = p;
  el.style.transform = `translateY(${lerp(dy, 0, p)}px)`;
};

const cursorSvg = (id) =>
  `<svg id="${id}" class="abs" style="left:0;top:0;width:44px;height:44px;z-index:9;opacity:0;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3))" viewBox="0 0 24 24"><path d="M4 3 L4 19 L8.6 14.8 L11.6 21 L14.2 19.8 L11.2 13.8 L17.4 13.8 Z" fill="#14181f" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const pressOf = (t, at) => Math.sin(Math.PI * step(t, at - 0.12, at + 0.18, (x) => x));
// the arrow's tip sits at 7,5 of its 44 px box
const cursorAt = (id, x, y, o, press) => {
  $("#" + id).style.opacity = o;
  $("#" + id).style.transform = `translate(${x - 7}px, ${y - 5}px) scale(${1 - 0.14 * press})`;
};

// ---- the repository of problems
// Browsing the real site (video/capture.js): home, the feed, a tap on dark mode, a discussion that opens inside its post.
const OPENED = 46.0; // film time of the press on the discussion button
const FY = (css) => -css * FEED.k;
const REPO_KF = [ // [u, page offset]
  [0.6, 0], [2.0, FY(FEED.browse - FEED.head + 14)], [2.8, FY(FEED.browse - FEED.head + 14)], [4.2, FY(FEED.box - FEED.head)], [5.4, FY(FEED.box - FEED.head)], [6.9, FY(FEED.post - FEED.head - 4)],
  [12.5, FY(FEED.post - FEED.head - 4)], [14.0, FY(FEED.post - FEED.head + 330)],
];
const feedY = (u) => {
  if (u <= REPO_KF[0][0]) return 0;
  for (let i = 1; i < REPO_KF.length; i++) if (u <= REPO_KF[i][0]) return lerp(REPO_KF[i - 1][1], REPO_KF[i][1], step(u, REPO_KF[i - 1][0], REPO_KF[i][0], ease.inOut));
  return REPO_KF.at(-1)[1];
};
const RP_CAPS = ["Browse every problem", "Open any discussion"];
scene(
  "repo", 36.4, NIGHT.end + OV,
  (u, t) => {
    pushRoot("rp-all", u, NIGHT.end - 36.4);
    fade($("#rp-head"), step(u, 0.35, 0.95), 30);
    capDraw("rp-cap", u, 13.5);
    const c = step(t, OPENED - 0.15, OPENED + 0.25, ease.inOut);
    $("#rp-capin").style.transform = `translateY(${-80 * c}px)`;
    RP_CAPS.forEach((_, i) => ($("#rp-c" + i).style.opacity = clamp(1 - Math.abs(c - i) * 1.6)));
    // the pointer: theme button, the discussion button of the post, theme button again, then out of the way
    const talk = atFeed(FEED.talk, FY(FEED.post - FEED.head - 4)), home = [900, 780];
    const legs = [[43.3, 44.25, [NIGHT.x, NIGHT.y]], [44.9, 45.8, talk], [46.9, 47.8, [NIGHT.x, NIGHT.y]], [48.4, 49.2, home]];
    let [x, y] = home;
    for (const [a, b, to] of legs) { const p = step(t, a, b, ease.inOut); x = lerp(x, to[0], p); y = lerp(y, to[1], p); }
    cursorAt("rp-cur", x, y, step(t, 43.2, 43.6) * (1 - step(t, 48.9, 49.3)), pressOf(t, NIGHT.on) + pressOf(t, OPENED) + pressOf(t, NIGHT.off));
  },
  `<div id="rp-all" class="abs" style="inset:0">
    <div id="rp-head" class="big" style="top:48px;font-size:72px">A repository of problems.</div>
    ${capBlock("rp-cap", `<div class="abs" style="inset:0;overflow:hidden;border-radius:16px"><div id="rp-capin">${RP_CAPS.map((c, i) => `<div id="rp-c${i}" style="height:80px">${c}</div>`).join("")}</div></div>`)}
    ${cursorSvg("rp-cur")}
  </div>`,
);

// ---- a member profile with badges
const PB_STOPS = {
  bronze: ["#e2a574", "#a8683a", "#6e3f20"],
  silver: ["#f4f6f9", "#a5afbd", "#667180"],
  gold: ["#fbe6a4", "#d4a237", "#8a5f12"],
  obs: ["#e3d9ff", "#9a84f0", "#53409e"],
};
const pbDefs = `<svg width="0" height="0" style="position:absolute"><defs>${Object.entries(PB_STOPS).map(([k, [a, b, c]]) => `<linearGradient id="pb-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join("")}<linearGradient id="pb-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a34"/><stop offset="1" stop-color="#11151b"/></linearGradient></defs></svg>`;
const miniBadge = (i, tier, num, unit) => {
  const m = `url(#pb-${tier})`, glow = { bronze: "#e2a574", silver: "#dfe5ee", gold: "#f1cf7a", obs: "#c3b4ff" }[tier];
  return `<div id="pfb-${i}" class="pf-bdg abs" style="width:150px;height:166px;left:${i * 170}px;top:0;opacity:0"><svg viewBox="0 0 112 124" style="width:100%;height:100%;overflow:visible;filter:drop-shadow(0 8px 12px rgba(20,24,31,.22))"><path d="M56 2 L106 31 V93 L56 122 L6 93 V31 Z" fill="${m}"/><path d="M56 10 L99 35 V89 L56 114 L13 89 V35 Z" fill="url(#pb-f)"/><path d="M56 10 L99 35 V89 L56 114 L13 89 V35 Z" fill="none" stroke="${glow}" stroke-opacity=".35"/><g opacity=".9">${vbLaurel("l", m)}${vbLaurel("r", m)}</g><text x="56" y="72" text-anchor="middle" font-weight="700" font-size="${String(num).length >= 2 ? 30 : 34}" letter-spacing="-1" fill="${m}">${num}</text><path d="M14 94 H98 L92 104 L98 114 H14 L20 104 Z" fill="${m}"/><text x="56" y="108" text-anchor="middle" font-weight="700" font-size="8.5" letter-spacing="1.4" fill="#14171c">${unit}</text></svg></div>`;
};
const PF_BADGES = [["bronze", 1, "PROBLEMS"], ["silver", 10, "COMMENTS"], ["gold", 25, "FACED IT"], ["obs", 1, "SPECIAL"]];
scene(
  "profile", T(42.0), T(48.2 + OV),
  (u) => {
    pushRoot("pf-all", u, 6.2);
    const p = step(u, 0.3, 1.1, ease.spring), card = $("#pf-card");
    card.style.opacity = step(u, 0.3, 0.7);
    card.style.transform = `translateY(${lerp(120, 0, p)}px)`;
    [12, 48, 31].forEach((v, i) => ($("#pf-n" + i).textContent = String(Math.round(v * step(u, 0.9 + 0.12 * i, 2.1 + 0.12 * i, ease.out)))));
    PF_BADGES.forEach((_, i) => {
      const b = step(u, 1.5 + 0.28 * i, 2.1 + 0.28 * i, ease.spring), el = $("#pfb-" + i);
      el.style.opacity = step(u, 1.5 + 0.28 * i, 1.8 + 0.28 * i);
      el.style.transform = `scale(${lerp(0.4, 1, b)})`;
    });
    // Follow turns into Following with a small press
    const f = step(u, 3.6, 3.9), press = Math.sin(Math.PI * step(u, 3.5, 3.9, (x) => x)), btn = $("#pf-follow");
    btn.style.transform = `scale(${1 - 0.06 * press})`;
    btn.style.background = lerpColor("#1f4e79", "#e8f0f8", f);
    btn.style.color = lerpColor("#ffffff", "#1f4e79", f);
    $("#pf-follow-t").textContent = f > 0.5 ? "Following" : "Follow";
    capDraw("pf-cap", u, 5.7);
  },
  `<div id="pf-all" class="abs" style="inset:0">${pbDefs}
    <div id="pf-card" class="card" style="left:160px;top:130px;width:760px;height:660px">
      <div class="abs" style="left:40px;top:40px;width:130px;height:130px;border-radius:50%;background:#1f4e79;color:#fff;font-size:62px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 6px #1f4e7933">S</div>
      <div class="t" style="left:196px;top:52px;font-size:46px;font-weight:700;letter-spacing:-.02em">Sankalp Gaur</div>
      <div class="t muted" style="left:198px;top:118px;font-size:30px">@sankalp</div>
      <div id="pf-follow" class="pill" style="left:540px;top:60px;width:180px;height:64px;background:#1f4e79;color:#fff;font-size:30px;border:2px solid #1f4e79"><span id="pf-follow-t">Follow</span></div>
      ${["Problems", "Comments", "Faced"].map((l, i) => `<div class="abs" style="left:${40 + i * 240}px;top:214px"><div id="pf-n${i}" class="t" style="left:0;top:0;font-size:60px;font-weight:700;letter-spacing:-.02em">0</div><div class="t muted" style="left:0;top:72px;font-size:28px">${l}</div></div>`).join("")}
      <div class="abs" style="left:40px;right:40px;top:350px;height:1px;background:var(--edge)"></div>
      <div class="t muted" style="left:40px;top:378px;font-size:30px;font-weight:500">Badges</div>
      <div class="abs" style="left:46px;top:436px;width:680px;height:170px">${PF_BADGES.map(([t, n, un], i) => miniBadge(i, t, n, un)).join("")}</div>
    </div>
    ${capBlock("pf-cap", "See who is behind every problem")}
  </div>`,
);

// ---- a seeker posts a real problem, solvers step in and connect
const SOLVERS = [
  ["Maya", "#d6568f", "I can help with this."],
  ["Arjun", "#1f4e79", "I will build a prototype."],
  ["Lena", "#1f7a55", "I know image search well."],
];
scene(
  "connect", T(48.2), T(55.0 + OV),
  (u) => {
    pushRoot("cn-all", u, 6.8);
    const sp = step(u, 0.3, 1.0, ease.spring), cp = step(u, 0.6, 1.3, ease.spring);
    const sk = $("#cn-seeker");
    sk.style.opacity = step(u, 0.3, 0.7);
    sk.style.transform = `scale(${lerp(0.6, 1, sp)})`;
    // the new problem pings out to the solvers
    const pg = step(u, 1.2, 2.2, ease.out);
    $("#cn-ping").style.opacity = 0.4 * (1 - pg) * (u >= 1.2 ? 1 : 0);
    $("#cn-ping").style.transform = `scale(${lerp(1, 1.7, pg)})`;
    // the answers share one frame, like comments in a post, and it grows with each of them
    const panel = $("#cn-panel");
    panel.style.opacity = step(u, 2.1, 2.4);
    panel.style.height = 148 + 136 * SOLVERS.reduce((h, _, i) => h + (i ? step(u, 1.75 + 0.7 * i, 2.25 + 0.7 * i, ease.inOut) : 0), 0) + "px";
    SOLVERS.forEach((_, i) => {
      const p = step(u, 2.2 + 0.7 * i, 2.9 + 0.7 * i, ease.spring), el = $("#cn-" + i);
      el.style.opacity = step(u, 2.2 + 0.7 * i, 2.5 + 0.7 * i);
      el.style.transform = `translateY(${lerp(50, 0, p)}px) scale(${lerp(0.94, 1, p)})`;
    });
    // an amber line joins the seeker to the first solver, then the badge of the moment appears
    const ln = step(u, 4.3, 5.0, ease.inOut);
    $("#cn-line").setAttribute("y2", lerp(352, 434, ln));
    $("#cn-line").style.opacity = u >= 4.3 ? 1 : 0;
    const pl = step(u, 4.9, 5.3, ease.spring), pill = $("#cn-pill");
    pill.style.opacity = step(u, 4.9, 5.2);
    pill.style.transform = `scale(${lerp(0.7, 1, pl)})`;
    capDraw("cn-cap", u, 6.5);
  },
  `<div id="cn-all" class="abs" style="inset:0">
    <div id="cn-ping" class="abs" style="left:350px;top:150px;width:600px;height:190px;border-radius:14px;border:4px solid #c8741a;opacity:0"></div>
    <div id="cn-seeker" class="abs" style="left:180px;top:200px;width:96px;height:96px;border-radius:50%;background:#c8741a;color:#fff;font-size:44px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(20,24,31,.18)">S</div>
    <div class="t" style="left:98px;top:304px;font-size:30px;font-weight:700;width:260px;text-align:center">Sankalp Gaur</div>
    <div class="t muted" style="left:352px;top:108px;font-size:30px;font-weight:500">Seeker</div>
    <svg class="abs" style="left:0;top:0;width:1080px;height:1080px" stroke="#c8741a" stroke-width="6" stroke-linecap="round"><line id="cn-line" x1="228" y1="352" x2="228" y2="352" style="opacity:0"/></svg>
    <div id="cn-pill" class="pill" style="left:262px;top:366px;height:52px;padding:0 22px;background:#c8741a;color:#fff;font-size:30px;opacity:0">Connected</div>
    <div id="cn-panel" class="card" style="left:170px;top:434px;width:780px;height:148px;opacity:0"></div>
    ${SOLVERS.map(([n, c, m], i) => `<div id="cn-${i}" class="rep cn-row" style="left:170px;top:${450 + i * 136}px"><i style="background:${c}">${n[0]}</i><b>${n}</b><em class="abs" style="left:${116 + n.length * 20 + 24}px;top:22px;font-style:normal;font-size:24px;font-weight:600;color:#1f7a55;background:#1f7a5518;border-radius:999px;padding:4px 14px">Solver</em><span>${m}</span></div>`).join("")}
    ${capBlock("cn-cap", "Connect with solution givers")}
  </div>`,
);

// ---- how it works, and the payoff: a problem goes from posted to solved
const SV_STEPS = [["Post", "Share it"], ["Discuss", "Talk it through"], ["Build", "Build the fix"], ["Solved", "Problem closed"]];
const SVX = [190, 423, 657, 890];
scene(
  "solved", T(55.0), T(58.8 + OV),
  (u) => {
    pushRoot("sv-all", u, 3.8);
    fade($("#sv-head"), step(u, 0.3, 0.9), 30);
    // the track draws from node to node while each step lights up
    $("#sv-track").setAttribute("x2", lerp(SVX[0], SVX[3], step(u, 0.5, 2.3, ease.inOut)));
    SV_STEPS.forEach((_, i) => {
      const a = step(u, 0.5 + 0.6 * i, 0.85 + 0.6 * i, ease.spring), n = $("#sv-n" + i), last = i === 3;
      n.style.transform = `scale(${lerp(0.7, 1, a)})`;
      n.style.background = lerpColor("#ffffff", last ? "#1f7a55" : "#1f4e79", step(u, 0.5 + 0.6 * i, 0.8 + 0.6 * i));
      n.style.borderColor = last ? lerpColor("#1f4e79", "#1f7a55", step(u, 2.3, 2.6)) : "#1f4e79";
      n.style.color = lerpColor("#1f4e79", "#ffffff", step(u, 0.5 + 0.6 * i, 0.8 + 0.6 * i));
      const lab = $("#sv-l" + i);
      lab.style.opacity = step(u, 0.3 + 0.6 * i, 0.7 + 0.6 * i);
      lab.style.transform = `translateY(${lerp(14, 0, step(u, 0.3 + 0.6 * i, 0.7 + 0.6 * i))}px)`;
    });
  },
  `<div id="sv-all" class="abs" style="inset:0">
    <div id="sv-head" class="big" style="top:66px;font-size:72px">How it works</div>
    <svg class="abs" style="left:0;top:0;width:1080px;height:1080px" stroke-linecap="round"><line x1="190" y1="282" x2="890" y2="282" stroke="#dfe3e8" stroke-width="6"/><line id="sv-track" x1="190" y1="282" x2="190" y2="282" stroke="#1f4e79" stroke-width="6"/></svg>
    ${SV_STEPS.map(([n, sub], i) => `<div id="sv-n${i}" class="sv-node abs" style="left:${SVX[i] - 44}px;top:238px;width:88px;height:88px;border-radius:50%;background:#fff;border:4px solid #1f4e79;color:#1f4e79;font-size:38px;font-weight:700;display:flex;align-items:center;justify-content:center"><span>${i + 1}</span></div>
    <div id="sv-l${i}" class="abs" style="left:${SVX[i] - 116}px;top:346px;width:232px;text-align:center;opacity:0"><div style="font-size:38px;font-weight:700;letter-spacing:-.01em">${n}</div><div class="muted" style="font-size:28px;margin-top:4px;white-space:nowrap">${sub}</div></div>`).join("")}
  </div>`,
);


// ---- one problem card travels through three scenes: it arrives beside the seeker, drops into the how-it-works strip
// and turns Solved, then settles at the centre of the community. Three poses, one element.
const FCP = { a: [350, 150, 600, 190], b: [160, 560, 760, 250], c: [240, 375, 600, 190] };
const mixPose = (p, q, k) => p.map((v, i) => lerp(v, q[i], k));
scene(
  "fcard", T(48.2), T(42) - 42 + 36.4 + SH + 3.3 + 0.5,
  (u, t) => {
    t -= T(42) - 42; // back to story time
    const tc = clamp(t, 36.4 + SH, 39.7 + SH) - SH; // the community clock, same clamp as scenes-4
    const p1 = step(t, 55.0, 55.7, ease.inOut), p2 = step(t, 58.8, 59.5, ease.inOut);
    const [l, tp, w, h] = mixPose(mixPose(FCP.a, FCP.b, p1), FCP.c, p2);
    const enter = step(t, 48.8, 49.5, ease.spring), el = $("#fcard");
    // the community clock cycles the card through sectors
    const idx = Math.floor(Math.max(0, tc - 37.0) / 0.9) % CLOSE_PROBLEMS.length, [ctag, ctitle, faced] = CLOSE_PROBLEMS[idx];
    const e = step(tc, 39.0, 39.5, ease.inOut);
    const solvedT = 57.3, done = step(t, solvedT, solvedT + 0.4, ease.out);
    const sc = (t >= 58.8 ? 1 - 0.9 * e : 1) * (1 + 0.025 * Math.sin(Math.PI * step(t, solvedT, solvedT + 0.6, (x) => x)));
    el.style.opacity = step(t, 48.8, 49.2) * (1 - e);
    el.style.left = l + "px"; el.style.top = tp + "px"; el.style.width = w + "px"; el.style.height = h + "px";
    el.style.transform = `translateX(${lerp(60, 0, enter)}px) scale(${sc})`;
    el.style.transformOrigin = `${CX - l}px ${CY - tp}px`;
    el.style.borderColor = lerpColor("#dfe3e8", "#1f7a55", done * (1 - p2));
    el.style.borderWidth = lerp(1, 3, p1 * (1 - p2)) + "px";
    const tag = $("#fc-tag"), row = lerp(128, 184, p1 * (1 - p2));
    tag.textContent = "#" + ctag;
    tag.style.top = row + "px";
    $("#fc-face").style.top = row + "px";
    $("#fc-n").textContent = faced;
    const ti = $("#fc-title");
    ti.textContent = ctitle;
    ti.style.top = lerp(28, 80, p1 * (1 - p2)) + "px";
    ti.style.width = w - 64 + "px";
    ti.style.fontSize = lerp(36, 38, p1 * (1 - p2)) + "px";
    const extra = p1 * (1 - p2);
    $("#fc-meta").style.opacity = extra;
    $("#sv-pill").style.opacity = extra;
    $("#sv-status").textContent = t >= solvedT ? "solved" : "unsolved";
    const pill = $("#sv-pill");
    pill.style.color = lerpColor("#c8741a", "#1f7a55", done);
    // the "?" resolves: the open ring turns and closes into a solved ring with a tick
    const ring = $("#sv-ring"), L = 2 * Math.PI * 15;
    ring.style.strokeDasharray = L;
    ring.style.strokeDashoffset = L * (1 - step(t, solvedT, solvedT + 0.55, ease.out));
    $("#sv-open").style.opacity = 1 - step(t, solvedT, solvedT + 0.25);
    $("#sv-open").style.transform = `rotate(${180 * step(t, solvedT, solvedT + 0.5, ease.inOut)}deg)`;
    $("#sv-check").style.opacity = step(t, solvedT, solvedT + 0.2);
    $("#sv-check").style.transform = `scale(${lerp(0.7, 1, step(t, solvedT, solvedT + 0.5, ease.spring))})`;
    const rp = step(t, solvedT, solvedT + 0.7, ease.out);
    $("#sv-rip").style.opacity = 0.45 * (1 - rp) * (t >= solvedT ? 1 : 0);
    $("#sv-rip").style.transform = `scale(${lerp(0.6, 3.2, rp)})`;
  },
  `<div id="fcard" class="card" style="left:350px;top:150px;width:600px;height:190px;opacity:0">
    <div id="fc-tag" class="t" style="left:32px;top:128px;font-size:29px;color:var(--accent)"></div>
    <div id="fc-face" class="t muted" style="right:32px;top:128px;font-size:29px;font-weight:600;display:flex;align-items:center">${ico(I_HAND, 32)}<span style="margin-left:10px"><span>I face this · </span><span id="fc-n"></span></span></div>
    <div id="sv-pill" class="pill" style="right:32px;top:22px;height:54px;padding:0;color:#c8741a;font-size:30px;opacity:0"><i id="sv-rip" class="abs" style="left:17px;top:27px;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;background:#1f7a55;opacity:0"></i><span class="abs" style="left:0;top:10px;width:34px;height:34px"><svg id="sv-open" class="abs" style="left:0;top:0;width:34px;height:34px" viewBox="0 0 40 40" fill="none" stroke-linecap="round"><path d="M20 5a15 15 0 1 0 14.2 10" stroke="#1f4e79" stroke-width="4.5"/><circle cx="31.5" cy="8.5" r="4.2" fill="#c8741a"/></svg><svg id="sv-check" class="abs" style="left:0;top:0;width:34px;height:34px;opacity:0" viewBox="0 0 40 40" fill="none" stroke="#1f7a55" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle id="sv-ring" cx="20" cy="20" r="15"/><path d="M12.5 20.5l5.5 5.5 10-11.5"/></svg></span><span id="sv-status" style="position:relative;margin-left:42px">unsolved</span></div>
    <div id="fc-title" style="text-wrap:balance;position:absolute;left:32px;top:80px;white-space:normal;font-size:36px;font-weight:600;line-height:1.2;letter-spacing:-.02em"></div>
    <div id="fc-meta" class="t" style="left:32px;top:32px;font-size:29px;font-weight:700;opacity:0"><span>Sankalp Gaur</span><span class="muted" style="font-weight:400;margin-left:10px">· 2h ago</span></div>
  </div>`,
);

// ---- the invitation: three short lines
const CTA = [["Post it.", "#14181f"], ["Find one.", "#14181f"], ["Join the community.", "#1f4e79"]];
scene(
  "cta", T(62.1), T(END0),
  (u) => {
    const ex = step(u, 2.5, 2.9, ease.inOut);
    CTA.forEach((_, i) => {
      const p = step(u, 0.2 + 0.6 * i, 0.8 + 0.6 * i, ease.out), el = $("#cta-" + i);
      el.style.opacity = p * (1 - ex);
      el.style.transform = `translateY(${lerp(50, 0, p) - 40 * ex}px)`;
      el.style.filter = `blur(${lerp(10, 0, p)}px)`;
    });
  },
  CTA.map(([t, c], i) => `<div id="cta-${i}" class="cta-line big" style="top:${300 + i * 130}px;font-size:92px;color:${c};opacity:0">${t}</div>`).join(""),
);
