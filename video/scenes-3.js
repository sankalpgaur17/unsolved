// ---- Scenes 4-5: the site reveal (15-20.4s) and five feature beats (20-36s).
const FEAT_CSS = `
.card{position:absolute;background:#fff;border:1px solid var(--edge);border-radius:14px;box-shadow:0 14px 40px rgba(20,24,31,.09)}
.t{position:absolute;white-space:nowrap}
.muted{color:var(--muted)}
.chip{position:absolute;left:70px;width:940px;height:112px;padding:0 30px;display:flex;align-items:center;font-size:34px;line-height:1.22;font-weight:500;background:#fff;border:1px solid var(--edge);border-radius:14px;box-shadow:0 10px 28px rgba(20,24,31,.07)}
.chip b{font-weight:700;margin-right:.3em;color:var(--accent)}
.chip>div{display:block}
.pill{position:absolute;border-radius:999px;font-weight:600;display:flex;align-items:center;justify-content:center;white-space:nowrap}
.cat{position:absolute;width:280px;height:220px;border-radius:14px;background:#fff;border:1px solid var(--edge);box-shadow:0 10px 28px rgba(20,24,31,.07)}
.cat i{position:absolute;left:24px;top:24px;width:56px;height:56px;border-radius:50%}
.cat b{position:absolute;left:24px;top:116px;font-size:36px;font-weight:700;letter-spacing:-.02em}
.cat span{position:absolute;left:24px;top:166px;font-size:28px;color:var(--muted)}
.rep{position:absolute;left:150px;width:780px;height:116px;border-radius:14px;background:#fff;border:1px solid var(--edge);box-shadow:0 10px 28px rgba(20,24,31,.07)}
.rep i{position:absolute;left:22px;top:22px;width:72px;height:72px;border-radius:50%;color:#fff;font-style:normal;font-weight:700;font-size:34px;display:flex;align-items:center;justify-content:center}
.rep b{position:absolute;left:116px;top:16px;font-size:34px;font-weight:700}
.rep span{position:absolute;left:116px;top:62px;font-size:32px;color:var(--muted);white-space:nowrap}
`;
document.head.insertAdjacentHTML("beforeend", "<style>" + FEAT_CSS + "</style>");

const PHARM = "Finding a nearby pharmacy that has your medicine in stock";
const FIN = "Small shops cannot take digital payments offline";
const logoMini = (s) => `<svg class="abs" style="width:${s}px;height:${s}px" viewBox="0 0 40 40" fill="none" stroke-linecap="round"><path d="M20 5a15 15 0 1 0 14.2 10" stroke="#1f4e79" stroke-width="4.5"/><circle cx="31.5" cy="8.5" r="4.2" fill="#c8741a"/></svg>`;

// ---- aura: two slow, soft colour blooms behind the product scenes so the light background has depth
scene(
  "aura", 15, T(62.1),
  (u, t) => {
    t = clamp(t, 15, T(62.1)); // off-stage state must not depend on seek history
    const a = $("#au-a"), b = $("#au-b"), k = step(t, 15, 16.5) * (1 - step(t, T(62.1) - 0.9, T(62.1)));
    a.style.opacity = 0.55 * k; b.style.opacity = 0.5 * k;
    a.style.transform = `translate(${Math.sin(t * 0.35) * 90}px, ${Math.cos(t * 0.3) * 70}px)`;
    b.style.transform = `translate(${Math.cos(t * 0.3) * 90}px, ${Math.sin(t * 0.4) * 70}px)`;
  },
  `<div id="au-a" class="abs" style="left:-220px;top:-160px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,#cfe0f4 0%,rgba(207,224,244,0) 68%)"></div><div id="au-b" class="abs" style="left:560px;top:640px;width:700px;height:700px;border-radius:50%;background:radial-gradient(circle,#fbe3c6 0%,rgba(251,227,198,0) 68%)"></div>`,
);

// ---- Scene 4: the site appears as the one stop place.
scene(
  "site", 15, 20.4,
  (u) => {
    $("#scene-site").style.background = `rgba(255,255,255,${1 - step(u, 0, 0.8)})`;
    const e = step(u, 4.5, 5.2, ease.inOut);
    const all = $("#st-all");
    all.style.opacity = 1 - e;
    all.style.transform = `translateY(${-70 * e}px)`;
    const h = $("#st-head"), hp = step(u, 0.6, 1.2);
    h.style.opacity = hp;
    h.style.transform = `translateY(${lerp(30, 0, hp)}px)`;
    for (let i = 0; i < 3; i++) {
      const c = step(u, 2.0 + 0.8 * i, 2.6 + 0.8 * i, ease.out), el = $("#aud-" + i);
      el.style.opacity = c;
      el.style.transform = `translateX(${lerp(140, 0, c)}px)`;
    }
  },
  `<div id="st-all" class="abs" style="inset:0">
    <div id="st-head" class="big" style="top:70px;font-size:84px">Post and find problems.</div>
    <div id="aud-0" class="chip" style="top:566px"><div><b>For students:</b><span>find problems for projects</span></div></div>
    <div id="aud-1" class="chip" style="top:690px"><div><b>For innovators:</b><span>find problems worth building</span></div></div>
    <div id="aud-2" class="chip" style="top:814px"><div><b style="display:block;margin:0">Have a problem?</b><span>post it, meet people who solve it</span></div></div>
  </div>`,
);

// ---- dark mode, stage side: a dark disc grows out of the theme button under everything (times in scenes-6.js)
const NIGHT = { on: 44.4, off: 48.0, end: 50.4, x: 758, y: 225 }; // film time of the two clicks, and the button on the stage
const nightR = (t) => 1250 * (step(t, NIGHT.on, NIGHT.on + 0.75, ease.inOut) - step(t, NIGHT.off, NIGHT.off + 0.75, ease.inOut));
const nightClip = (t, dx = 0, dy = 0) => `circle(${nightR(t)}px at ${NIGHT.x - dx}px ${NIGHT.y - dy}px)`;
scene(
  "night", 42, NIGHT.end + 0.45,
  (u, t) => { $("#nt-bg").style.clipPath = nightClip(t); },
  `<div id="nt-bg" class="abs" style="inset:0;background:radial-gradient(circle at 18% 12%,#1a2b40 0%,rgba(26,43,64,0) 45%),radial-gradient(circle at 85% 92%,#33240f 0%,rgba(51,36,15,0) 42%),#0b0f14;clip-path:circle(0px at 50% 50%)"></div>`,
);

// ---- one continuous frame: a single browser window enters at 15 s, steps back behind the feature beats, then becomes the
// repository browser (36.4-42 s), then the page whose theme is switched (42-50.4 s). It shows real captures of the site.
const FR_END = NIGHT.end + 0.45;
scene(
  "frame", 15, FR_END,
  (u, t) => {
    const pose = step(t, 19.6, 20.5, ease.inOut), enter = step(t, 15.1, 16.1, ease.spring);
    const l = lerp(110, 30, pose), tp = lerp(200, 160, pose), w = lerp(860, 1020, pose), h = lerp(350, 740, pose);
    const win = $("#fr-win");
    win.style.left = l + "px"; win.style.top = tp + "px"; win.style.width = w + "px"; win.style.height = h + "px";
    const out = step(t, NIGHT.end, FR_END, ease.inOut);
    win.style.opacity = step(t, 15.1, 15.5) * (1 - out);
    const tilt = step(t, 15.1, 18.0, ease.out), push = 1 + 0.04 * step(t, 20.5, 36.0) * (1 - step(t, 36.0, 36.8, ease.inOut));
    win.style.transform = `perspective(1500px) rotateX(${lerp(16, 0, tilt)}deg) rotateY(${lerp(-18, 0, tilt)}deg) translateY(${lerp(140, 0, enter) - 110 * out}px) scale(${lerp(1, 0.94, out) * push})`;
    $("#fr-sheen").style.transform = `translateX(${lerp(-120, 220, step(t, 16.0, 17.6, ease.inOut))}%)`;
    $("#fr-sheen").style.opacity = Math.sin(Math.PI * step(t, 16.0, 17.6, (x) => x)) * 0.9;
    win.style.filter = out > 0 ? `blur(${lerp(0, 8, out)}px)` : "none";
    // camera: the page gently scrolls on arrival, sits still behind the features, then moves over the grid
    const cam = t >= 36.4 ? camAt(REPO_KF, t - 36.4) : [0.85, 0, 0];
    const k = (w / 1020) * cam[0];
    const drift = t < 36.4 ? -30 * clamp((t - 15) / 5) * (1 - pose) : 0;
    for (const im of [$("#fr-img"), $("#fr-dark")]) im.style.transform = `translate(${cam[1]}px, ${cam[2] + drift}px) scale(${k})`;
    // the theme switch: the dark page is revealed by the same disc as the stage; its header stays put like the real one
    $("#fr-night").style.clipPath = nightClip(t, l, tp);
    win.style.borderColor = lerpColor("#dfe3e8", "#2a323d", nightR(t) / 1250);
    const stuck = t >= 43.7 ? 1 : 0;
    for (const h of [$("#fr-head"), $("#fr-dhead")]) h.style.opacity = stuck;
    // behind the beats the page is veiled so the feature cards own the eye; the veil lifts as the repository arrives
    const veil = 0.88 * pose * (1 - step(t, 35.9, 36.8, ease.inOut));
    $("#fr-veil").style.opacity = veil;
    $("#fr-img").style.filter = veil > 0.01 ? `blur(${(veil / 0.88) * 5}px)` : "none";
  },
  `<div id="fr-win" class="card" style="left:110px;top:200px;width:860px;height:350px;overflow:hidden;border-radius:18px;opacity:0"><div class="abs" style="left:0;top:0;right:0;height:36px;background:#f0f2f5;border-bottom:1px solid var(--edge);z-index:3"><i class="abs" style="left:14px;top:12px;width:12px;height:12px;border-radius:50%;background:#ff6159"></i><i class="abs" style="left:34px;top:12px;width:12px;height:12px;border-radius:50%;background:#ffbd2e"></i><i class="abs" style="left:54px;top:12px;width:12px;height:12px;border-radius:50%;background:#28c940"></i></div><img id="fr-img" src="shots/home-full.jpg" style="position:absolute;left:0;top:36px;width:1200px;transform-origin:0 0"><div id="fr-head" class="abs" style="left:0;top:36px;width:1020px;height:59px;overflow:hidden;opacity:0;z-index:1"><img src="shots/home-full.jpg" style="width:1020px;display:block"></div><div id="fr-night" class="abs" style="left:0;top:0;width:1020px;height:740px;z-index:3;overflow:hidden;background:#0f1319;clip-path:circle(0px at 50% 50%)"><img id="fr-dark" src="shots/home-dark.jpg" style="position:absolute;left:0;top:36px;width:1200px;transform-origin:0 0"><div id="fr-dhead" class="abs" style="left:0;top:36px;width:1020px;height:59px;overflow:hidden;opacity:0"><img src="shots/home-dark.jpg" style="width:1020px;display:block"></div><div class="abs" style="left:0;top:0;right:0;height:36px;background:#171c24;border-bottom:1px solid #2a323d">${["#ff6159", "#ffbd2e", "#28c940"].map((c, i) => `<i class="abs" style="left:${14 + 20 * i}px;top:12px;width:12px;height:12px;border-radius:50%;background:${c}"></i>`).join("")}</div></div><div id="fr-sheen" class="abs" style="left:0;top:0;width:45%;height:100%;z-index:4;background:linear-gradient(105deg,rgba(255,255,255,0) 20%,rgba(255,255,255,.75) 50%,rgba(255,255,255,0) 80%);opacity:0;pointer-events:none"></div><div id="fr-veil" class="abs" style="left:0;top:36px;right:0;bottom:0;background:#f5f6f8;opacity:0;z-index:2"></div></div>`,
);

// ---- Scene 5: five features around one persistent problem card.
const CATS = [
  ["Healthcare", "#e4574c"], ["Education", "#1f4e79"], ["Environment", "#1f7a55"],
  ["Technology", "#6b5bd6"], ["Transport", "#c8741a"], ["Fintech", "#0f8a8a"],
];
const CAPS = ["Post a problem", "Say you face it too", "Join the discussion", "Find problems fast", "Earn badges"];
const REPLIES = [
  ["Maya", "#d6568f", "Same in my town. I walk to three shops."],
  ["Arjun", "#1f4e79", "I can build a live stock checker."],
  ["Lena", "#1f7a55", "Local chemists could share a feed."],
];
// Badge art ported from public/badges.js (badgeLaurel / badgeSvg), bronze tier, First Step.
const vbLaurel = (side, fill) => {
  const sx = side === "l" ? -1 : 1;
  let out = "";
  for (let i = 0; i < 7; i++) {
    const t = i / 6, y = 44 + t * 50, x = 56 + sx * (36 - Math.sin(t * Math.PI * 0.5) * 6 - t * 14), r = sx * (-35 + t * 70);
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.2" ry="5" transform="rotate(${r.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${fill}"/>`;
  }
  return out;
};
const VB = 360, VBH = Math.round((VB * 124) / 112);
const vbSvg = `<svg viewBox="0 0 112 124" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 18px 24px rgba(20,24,31,.25))"><defs><linearGradient id="vb-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2a574"/><stop offset=".5" stop-color="#a8683a"/><stop offset="1" stop-color="#6e3f20"/></linearGradient><linearGradient id="vb-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a34"/><stop offset="1" stop-color="#11151b"/></linearGradient></defs><path d="M56 2 L106 31 V93 L56 122 L6 93 V31 Z" fill="url(#vb-m)"/><path d="M56 10 L99 35 V89 L56 114 L13 89 V35 Z" fill="url(#vb-f)"/><path d="M56 10 L99 35 V89 L56 114 L13 89 V35 Z" fill="none" stroke="#e2a574" stroke-opacity=".35"/><g opacity=".9">${vbLaurel("l", "url(#vb-m)")}${vbLaurel("r", "url(#vb-m)")}</g><text id="vb-num" x="56" y="72" text-anchor="middle" font-weight="700" font-size="34" letter-spacing="-1" fill="url(#vb-m)">1</text><path d="M14 94 H98 L92 104 L98 114 H14 L20 104 Z" fill="url(#vb-m)"/><text x="56" y="108" text-anchor="middle" font-weight="700" font-size="8.5" letter-spacing="1.4" fill="#14171c">PROBLEMS</text></svg>`;
const SPARKS = (() => {
  const r = rand(7);
  return Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2 + r() * 0.5, d: 90 + r() * 110, s: 8 + r() * 10 }));
})();
const POSE = { A: { x: 0, y: 0, s: 1 }, C: { x: 172, y: -140, s: 0.58 }, D: { x: -13, y: 122, s: 0.3 } };
const mix = (k, a, b, p) => lerp(a[k], b[k], p);

scene(
  "features", 20, 36.4,
  (u) => {
    // ---- caption pill: one line per beat, the strip slides up under a rounded mask
    let c = 0;
    for (let k = 1; k <= 4; k++) c += step(u, 3.2 * k - 0.15, 3.2 * k + 0.25, ease.inOut);
    const cap = $("#cap"), capIn = $("#cap-in"), cp = step(u, 0.2, 0.8);
    cap.style.opacity = cp * (1 - step(u, 15.4, 15.8));
    cap.style.transform = `translateY(${lerp(40, 0, cp)}px)`;
    capIn.style.transform = `translateY(${-80 * c}px)`;
    CAPS.forEach((_, i) => ($("#cap-" + i).style.opacity = clamp(1 - Math.abs(c - i) * 1.6)));

    // ---- beat a: the form types itself, the toggle flips, Post turns it into a card
    const pc = $("#pc"), enter = step(u, 0, 0.6, ease.out);
    const cp1 = step(u, 6.2, 7.0, ease.inOut), dp = step(u, 9.4, 10.4, ease.inOut);
    const px = lerp(mix("x", POSE.A, POSE.C, cp1), POSE.D.x, dp), py = lerp(mix("y", POSE.A, POSE.C, cp1), POSE.D.y, dp), ps = lerp(mix("s", POSE.A, POSE.C, cp1), POSE.D.s, dp);
    const bump = 1 + 0.025 * Math.sin(Math.PI * step(u, 2.8, 3.5, (x) => x));
    pc.style.transform = `translate(${px}px, ${py + 60 * (1 - enter)}px) scale(${ps * bump})`;
    pc.style.opacity = Math.min(step(u, 0, 0.4), 1 - step(u, 11.0, 11.5));
    typeInto("pc-t", PHARM, Math.floor(step(u, 0.5, 1.9, (x) => x) * PHARM.length));
    const lab = 1 - step(u, 2.8, 3.2);
    $("#pc-lab").style.opacity = lab;
    const tg = step(u, 2.0, 2.3, ease.inOut);
    $("#tg").style.background = lerpColor("#cfd6de", "#1f4e79", tg);
    $("#tg-k").style.left = lerp(4, 38, tg) + "px";
    $("#tg-sub").style.opacity = step(u, 2.15, 2.5);
    const press = Math.sin(Math.PI * step(u, 2.6, 2.9, (x) => x));
    $("#pc-post").style.transform = `scale(${1 - 0.06 * press})`;
    $("#pc-form").style.opacity = 1 - step(u, 2.75, 3.15);
    const meta = step(u, 3.0, 3.5);
    $("#pc-meta").style.opacity = meta;

    // ---- beat b: a cursor presses "I face this too", the ripple spreads, the counter ticks up
    const cur = $("#cur"), cm = step(u, 3.2, 3.9, ease.out);
    cur.style.opacity = Math.min(step(u, 3.2, 3.5), 1 - step(u, 5.4, 5.9));
    cur.style.transform = `translate(${lerp(860, 350, cm)}px, ${lerp(720, 586, cm)}px) scale(${1 - 0.12 * Math.sin(Math.PI * step(u, 3.9, 4.2, (x) => x))})`;
    const hit = step(u, 3.9, 4.15, (x) => x), btnEl = $("#pc-btn");
    btnEl.style.background = lerpColor("#ffffff", "#1f4e79", hit);
    btnEl.style.borderColor = lerpColor("#dfe3e8", "#1f4e79", hit);
    btnEl.style.color = lerpColor("#14181f", "#ffffff", hit);
    btnEl.style.transform = `scale(${1 - 0.05 * Math.sin(Math.PI * step(u, 3.9, 4.2, (x) => x)) + 0.03 * step(u, 4.2, 4.6, ease.out) * (1 - step(u, 4.6, 5.2))})`;
    // the hand waves once on the press
    $("#pc-hand").style.transform = `rotate(${28 * Math.sin(Math.PI * 3 * step(u, 4.0, 4.9, (x) => x)) * (1 - step(u, 4.0, 4.9))}deg)`;
    // three rings leave the button like a signal, then a few people who face it too float up from it
    for (let i = 0; i < 3; i++) {
      const rp = step(u, 3.95 + 0.14 * i, 4.9 + 0.14 * i, ease.out), r = $("#pc-r" + i);
      r.style.opacity = u >= 3.95 + 0.14 * i ? 0.55 * (1 - rp) : 0;
      r.style.transform = `scale(${lerp(1, 1.5 + 0.18 * i, rp)}, ${lerp(1, 1.9 + 0.3 * i, rp)})`;
    }
    for (let i = 0; i < 5; i++) {
      const fp = step(u, 4.15 + 0.16 * i, 5.3 + 0.16 * i, ease.out), a = $("#pc-f" + i);
      a.style.opacity = Math.sin(Math.PI * clamp(fp)) * (u >= 4.15 ? 1 : 0);
      a.style.transform = `translate(${lerp(0, 60 + 50 * i, fp)}px, ${lerp(0, 60 + 22 * (i % 3), fp)}px) scale(${lerp(0.5, 1, step(fp, 0, 0.3))})`;
    }
    const cs = step(u, 4.0, 5.8, ease.inOut);
    $("#pc-count").textContent = String(Math.round(lerp(3, 248, cs)));
    const cb = $("#pc-cnt");
    cb.style.transform = `scale(${1 + 0.09 * (cs > 0 && cs < 1 ? Math.abs(Math.sin(u * 15)) : 0)})`;
    cb.style.background = lerpColor("#f0f2f5", "#e8f0f8", step(u, 4.0, 4.3));
    cb.style.color = lerpColor("#14181f", "#1f4e79", step(u, 4.0, 4.3));
    $("#pc-q").style.opacity = step(u, 3.1, 3.6);
    $("#pc-q").style.transform = `scale(${lerp(0.7, 1, step(u, 3.1, 3.7, ease.spring))})`;

    // ---- beat c: the card shrinks up, three replies pop in
    REPLIES.forEach((_, i) => {
      const p = step(u, 7.0 + 0.5 * i, 7.6 + 0.5 * i, ease.spring), el = $("#rep-" + i), out = step(u, 9.6, 10.2, ease.inOut);
      el.style.opacity = Math.min(step(u, 7.0 + 0.5 * i, 7.3 + 0.5 * i), 1 - out);
      el.style.transform = `translateY(${lerp(40, 0, p) - 30 * out}px) scale(${lerp(0.9, 1, p)})`;
    });

    // ---- beat d: search types, a filter lights up, the card becomes a category tile
    const wrap = $("#gridwrap"), sp = step(u, 9.7, 10.3, ease.out);
    const wipe = step(u, 12.7, 13.7, ease.inOut);
    wrap.style.opacity = sp;
    wrap.style.clipPath = `circle(${lerp(1200, 0, wipe)}px at 540px 470px)`;
    $("#srch").style.transform = `translateY(${lerp(-30, 0, sp)}px)`;
    typeInto("search-text", "healthcare", Math.floor(step(u, 10.2, 11.4, (x) => x) * 10));
    const f = step(u, 11.5, 11.8);
    $("#flt-1").style.background = lerpColor("#ffffff", "#1f4e79", f);
    $("#flt-1").style.color = lerpColor("#14181f", "#ffffff", f);
    CATS.forEach((_, i) => {
      const el = $("#cat-" + i), p = step(u, 9.9 + 0.12 * i, 10.5 + 0.12 * i, ease.out);
      let o = p;
      if (i === 0) o = Math.min(1, step(u, 11.0, 11.5)) * p;
      el.style.opacity = o;
      el.style.transform = `translateY(${lerp(30, 0, p)}px)`;
      el.style.borderColor = i === 0 ? lerpColor("#dfe3e8", "#1f4e79", f) : "#dfe3e8";
      if (i !== 0) el.style.opacity = p * (1 - 0.3 * f);
    });

    // ---- beat e: the grid closes in a circle, the First Step badge springs in with a sweep and sparks
    const vb = $("#vb"), bp = step(u, 13.2, 14.1, ease.spring);
    vb.style.opacity = step(u, 13.1, 13.5) * (1 - step(u, 15.9, 16.35));
    vb.style.transform = `scale(${1 - 0.88 * step(u, 15.6, 16.2, ease.inOut)})`;
    $("#vb-art").style.transform = `scale(${lerp(0.3, 1, bp)}) rotate(${lerp(-8, 0, bp)}deg)`;
    $("#vb-band").style.transform = `translateX(${lerp(-60, 330, step(u, 14.0, 14.9, ease.inOut))}px) skewX(-12deg)`;
    const tp = step(u, 14.1, 14.7);
    $("#vb-title").style.opacity = tp;
    $("#vb-title").style.transform = `translateY(${lerp(20, 0, tp)}px)`;
    const sk = step(u, 13.9, 14.8, ease.out);
    SPARKS.forEach((s, i) => {
      const el = $("#spk-" + i), d = 150 + s.d * sk;
      el.style.opacity = Math.sin(Math.PI * sk);
      el.style.transform = `translate(${Math.cos(s.a) * d}px, ${Math.sin(s.a) * d}px) scale(${1 - 0.4 * sk})`;
    });
  },
  `<div id="feat-body" class="abs" style="left:0;top:0;width:1080px;height:900px">
    <div id="pc" class="card" style="left:130px;top:200px;width:820px;height:520px;transform-origin:0 0;z-index:5">
      <div id="pc-lab" class="t muted" style="left:40px;top:34px;font-size:28px;font-weight:500">Problem title</div>
      <div id="pc-title" class="t" style="left:40px;top:84px;width:740px;white-space:normal;font-size:42px;font-weight:600;line-height:1.2;letter-spacing:-.02em">${seg("pc-t")}</div>
      <div id="pc-form" class="abs" style="left:0;top:0;width:820px;height:520px">
        <div id="tg" class="abs" style="left:40px;top:262px;width:76px;height:42px;border-radius:21px;background:#cfd6de"><i id="tg-k" class="abs" style="left:4px;top:4px;width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.2)"></i></div>
        <div class="t" style="left:134px;top:262px;font-size:34px;font-weight:500">Post anonymously</div>
        <div id="tg-sub" class="t muted" style="left:134px;top:312px;font-size:28px;opacity:0">Your name stays hidden</div>
        <div id="pc-post" class="pill" style="left:40px;top:390px;width:260px;height:76px;background:var(--accent);color:#fff;font-size:32px">Post problem</div>
      </div>
      <div id="pc-meta" class="abs" style="left:0;top:0;width:820px;height:520px;opacity:0">
        <div class="pill" style="left:40px;top:262px;height:56px;padding:0 24px;background:#e4574c1a;color:#c0392f;font-size:30px">Healthcare</div>
        <div class="t muted" style="left:250px;top:268px;font-size:30px">Posted anonymously</div>
        <div id="pc-q" class="pill" style="left:590px;top:262px;height:56px;padding:0 20px 0 12px;background:#fbeedd;color:#c8741a;font-size:28px;opacity:0"><svg width="34" height="34" viewBox="0 0 40 40" fill="none" stroke-linecap="round" style="margin-right:8px"><path d="M20 5a15 15 0 1 0 14.2 10" stroke="#1f4e79" stroke-width="4.5"/><circle cx="31.5" cy="8.5" r="4.2" fill="#c8741a" stroke="none"/></svg>Unsolved</div>
        ${[0, 1, 2].map((i) => `<i id="pc-r${i}" class="abs" style="left:40px;top:340px;width:360px;height:80px;border-radius:40px;border:3px solid #1f4e79;opacity:0"></i>`).join("")}
        <div id="pc-btn" class="pill" style="left:40px;top:340px;width:360px;height:80px;border:2px solid var(--edge);background:#fff;font-size:34px;font-weight:600"><svg id="pc-hand" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:12px;transform-origin:60% 90%"><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg><span style="position:relative">I face this too</span></div>
        <div id="pc-cnt" class="pill" style="left:424px;top:340px;width:150px;height:80px;background:#f0f2f5;font-size:40px;font-weight:700"><span id="pc-count">3</span></div>
        ${[["M", "#d6568f"], ["A", "#1f4e79"], ["L", "#1f7a55"], ["N", "#6b5bd6"], ["R", "#e4574c"]].map(([c, col], i) => `<i id="pc-f${i}" class="abs" style="left:${440 + i * 10}px;top:350px;width:56px;height:56px;border-radius:50%;background:${col};color:#fff;font-style:normal;font-weight:700;font-size:26px;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 14px rgba(20,24,31,.2);opacity:0">${c}</i>`).join("")}
      </div>
    </div>
    <svg id="cur" class="abs" style="left:0;top:0;width:44px;height:44px;z-index:9;opacity:0;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))" viewBox="0 0 24 24"><path d="M4 3 L4 19 L8.6 14.8 L11.6 21 L14.2 19.8 L11.2 13.8 L17.4 13.8 Z" fill="#14181f" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>
    ${REPLIES.map(([n, col, txt], i) => `<div id="rep-${i}" class="rep" style="top:${400 + i * 140}px"><i style="background:${col}">${n[0]}</i><b>${n}</b><span>${txt}</span></div>`).join("")}
    <div id="gridwrap" class="abs" style="inset:0;opacity:0">
      <div id="srch" class="abs" style="left:100px;top:52px;width:880px;height:230px">
        <div class="card" style="left:0;top:0;width:880px;height:88px;border-radius:44px"><svg class="abs" style="left:28px;top:26px;width:36px;height:36px" viewBox="0 0 24 24" fill="none" stroke="#5d6877" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 L21 21"/></svg><div class="t" style="left:84px;top:20px;font-size:42px;font-weight:500">${seg("search-text")}</div></div>
        <div class="abs" style="left:0;top:118px;width:880px">
          ${["All", "Most faced", "Newest", "Anonymous"].map((n, i) => `<div id="flt-${i}" class="pill" style="left:${[0, 124, 372, 580][i]}px;top:0;height:56px;padding:0 26px;background:#fff;border:1px solid var(--edge);font-size:30px;font-weight:500">${n}</div>`).join("")}
        </div>
      </div>
      ${CATS.map(([n, col], i) => `<div id="cat-${i}" class="cat" style="left:${100 + (i % 3) * 300}px;top:${300 + Math.floor(i / 3) * 250}px"><i style="background:${col}1f;border:2px solid ${col}"></i><b>${n}</b><span>${[42, 31, 18, 27, 12, 35][i]} problems</span></div>`).join("")}
    </div>
    <div id="vb" class="abs" style="inset:0;opacity:0;transform-origin:540px 470px">
      ${SPARKS.map((s, i) => `<i id="spk-${i}" class="abs" style="left:${540 - s.s / 2}px;top:${340 - s.s / 2}px;width:${s.s}px;height:${s.s}px;border-radius:50%;background:${i % 2 ? "#c8741a" : "#e2a574"}"></i>`).join("")}
      <div id="vb-art" class="abs" style="left:${540 - VB / 2}px;top:150px;width:${VB}px;height:${VBH}px;transform-origin:50% 50%">${vbSvg}<div class="abs" style="inset:0;overflow:hidden;clip-path:polygon(50% 1%,98.5% 25.5%,98.5% 74.5%,50% 99%,1.5% 74.5%,1.5% 25.5%)"><div id="vb-band" class="abs" style="top:-20%;left:0;width:120px;height:140%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent)"></div></div></div>
      <div id="vb-title" class="big" style="top:640px;font-size:64px">First Step</div>
    </div>
  </div>
  <div id="cap" class="abs" style="left:140px;top:930px;width:800px;height:80px;border-radius:16px;background:var(--accent);box-shadow:0 12px 28px rgba(31,78,121,.28);overflow:hidden;opacity:0"><div id="cap-in" class="abs" style="left:0;top:0;width:800px">${CAPS.map((c, i) => `<div id="cap-${i}" style="height:80px;line-height:80px;text-align:center;font-size:32px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#fff">${c}</div>`).join("")}</div></div>`,
);
