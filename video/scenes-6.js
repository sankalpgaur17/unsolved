// ---- Scenes added for the site's newer features. Times here are film time (see timeline.js).

// ---- one search for people and problems, drawn like the site's own pop-up
const SEARCHES = [
  { q: "photos", type: [0.9, 1.7], show: 1.9, out: 3.9,
    people: [["C", "#6b5bd6", "Campus Photos", "@campusphotos"]],
    problems: [["Duplicate photos fill up phone storage", "Technology"], ["Old family photos are fading in albums", "Everyday Life"]] },
  { q: "san", type: [4.3, 4.65], show: 4.8, out: 99,
    people: [["S", "#1f4e79", "Sankalp Gaur", "@sankalp"]],
    problems: [["Thousands of screenshots, none easy to find", "Everyday Life"], ["Sandals and shoes never fit when bought online", "Everyday Life"]] },
];
const PICK = 6.4; // the press on the member, which opens the profile scene
scene(
  "find", NIGHT.end, T(42.0) + OV,
  (u) => {
    pushRoot("fd-all", u, T(42.0) - NIGHT.end);
    fade($("#fd-head"), step(u, 0.3, 0.9), 30);
    capDraw("fd-cap", u, 6.8);
    const box = $("#fd-box"), p = step(u, 0.2, 0.9, ease.spring);
    box.style.opacity = step(u, 0.2, 0.5);
    box.style.transform = `translateY(${lerp(70, 0, p)}px) scale(${lerp(0.95, 1, p)})`;
    const [a, b] = SEARCHES, n1 = Math.floor(step(u, ...a.type, (x) => x) * a.q.length), wipe = Math.floor(step(u, 3.85, 4.15, (x) => x) * a.q.length);
    const word = u < b.type[0] ? a.q.slice(0, n1 - wipe) : b.q.slice(0, Math.floor(step(u, ...b.type, (x) => x) * b.q.length));
    $("#fd-q").textContent = word;
    $("#fd-ph").style.opacity = word ? 0 : 1;
    $("#fd-hint").style.opacity = 1 - step(u, a.show - 0.25, a.show);
    $("#fd-caret").style.opacity = u > 0.7 && (word.length === 0 || Math.floor(u * 2.4) % 2 === 0) ? 1 : 0;
    SEARCHES.forEach((s, i) => {
      const gone = step(u, s.out, s.out + 0.2);
      $("#fd-s" + i).querySelectorAll(".fd-i").forEach((el, k) => {
        const e = step(u, s.show + 0.09 * k, s.show + 0.45 + 0.09 * k);
        el.style.opacity = e * (1 - gone);
        el.style.transform = `translateY(${lerp(26, 0, e)}px)`;
      });
    });
    const hit = $("#fd-s1 .fd-row"), h = step(u, 6.0, 6.3), pr = pressOf(u, PICK);
    hit.style.borderColor = lerpColor("#dfe3e8", "#1f4e79", h);
    hit.style.background = lerpColor("#ffffff", "#e8f0f8", h);
    if (pr > 0) hit.style.transform = `scale(${1 - 0.03 * pr})`;
    const c = step(u, 5.3, 6.2, ease.inOut);
    cursorAt("fd-cur", lerp(880, 430, c), lerp(820, 408, c), step(u, 5.2, 5.5), pr);
  },
  `<div id="fd-all" class="abs" style="inset:0">
    <div id="fd-head" class="big" style="top:48px;font-size:66px">Search people and problems.</div>
    <div id="fd-box" class="card" style="left:110px;top:160px;width:860px;height:730px;border-radius:20px">
      <svg class="abs" style="left:64px;top:64px;width:34px;height:34px" viewBox="0 0 24 24" fill="none" stroke="#5d6877" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 L21 21"/></svg>
      <div class="abs" style="left:36px;top:36px;width:788px;height:90px;border:2px solid var(--accent);border-radius:14px"></div>
      <div class="t" style="left:116px;top:58px;font-size:38px;font-weight:500"><span id="fd-q"></span><span id="fd-caret" class="caret" style="height:.95em;width:3px"></span></div>
      <div id="fd-ph" class="t muted" style="left:124px;top:60px;font-size:36px">Search problems or people</div>
      <div id="fd-hint" class="t muted" style="left:38px;top:156px;font-size:30px">Type a problem, a topic or a name.</div>
      ${SEARCHES.map((s, i) => `<div id="fd-s${i}" class="abs" style="inset:0">
        <div class="t fd-i" style="left:38px;top:152px;font-size:30px;font-weight:700">People</div>
        ${s.people.map(([c, col, n, h]) => `<div class="fd-i fd-row abs" style="left:36px;top:200px;width:788px;height:106px;border:2px solid var(--edge);border-radius:14px"><i class="abs" style="left:20px;top:17px;width:68px;height:68px;border-radius:50%;background:${col};color:#fff;font-style:normal;font-weight:700;font-size:32px;display:flex;align-items:center;justify-content:center">${c}</i><b class="t" style="left:110px;top:14px;font-size:34px;font-weight:700">${n}</b><span class="t muted" style="left:110px;top:57px;font-size:28px">${h}</span></div>`).join("")}
        <div class="t fd-i" style="left:38px;top:342px;font-size:30px;font-weight:700">Problems</div>
        ${s.problems.map(([n, c], k) => `<div class="fd-i fd-row abs" style="left:36px;top:${390 + 122 * k}px;width:788px;height:106px;border:2px solid var(--edge);border-radius:14px"><b class="t" style="left:24px;top:14px;font-size:32px;font-weight:600;letter-spacing:-.01em">${n}</b><span class="t muted" style="left:24px;top:57px;font-size:28px">${c}</span></div>`).join("")}
      </div>`).join("")}
    </div>
    ${capBlock("fd-cap", "One search for everything")}
    ${cursorSvg("fd-cur")}
  </div>`,
);

// ---- Just Shipped: the scroller glides in and stops on its first product, unsolved itself
const SLOT = 270, SGAP = 26, UN = 5; // the listing's place in the row
const SHIP0 = T(39.7 + SH - 0.001) + 0.001;
scene(
  "shipped", SHIP0, T(62.1) + OV,
  (u) => {
    pushRoot("sh-all", u, T(62.1) - SHIP0);
    fade($("#sh-head"), step(u, 0.25, 0.85), 34);
    fade($("#sh-sub"), step(u, 0.5, 1.1), 24);
    // the row runs right to left like the site's, easing to a stop with the listing in the middle
    const stop = 540 - SLOT / 2 - UN * (SLOT + SGAP), run = step(u, 0.2, 2.9, ease.out);
    const x = lerp(stop + 1500, stop, run);
    const pick = step(u, 2.7, 3.4, ease.spring);
    $("#sh-row").style.transform = `translateX(${x}px)`;
    document.querySelectorAll("#sh-row .sh-slot").forEach((el, i) => {
      if (i === UN) return;
      el.style.opacity = lerp(1, 0.55, pick);
      el.style.transform = `translateX(${(i < UN ? -34 : 34) * pick}px)`;
    });
    const un = $("#sh-un");
    un.style.transform = `scale(${lerp(1, 1.24, pick)})`;
    un.style.borderColor = lerpColor("#dfe3e8", "#1f4e79", step(u, 2.7, 3.1));
    un.style.boxShadow = `0 ${lerp(8, 26, pick)}px ${lerp(20, 60, pick)}px rgba(31,78,121,${lerp(0.06, 0.24, clamp(pick))})`;
    // the logo draws itself once more as the card settles
    const ring = $("#sh-ring"), L = ring.getTotalLength(), d = step(u, 2.7, 3.6, ease.inOut);
    ring.style.strokeDasharray = String(L);
    ring.style.strokeDashoffset = String(L * (1 - (u < 2.7 ? 1 : d)));
    $("#sh-dot").setAttribute("r", 4.2 * (1 + 0.35 * Math.sin(Math.PI * step(u, 3.4, 3.9, (q) => q))));
    fade($("#sh-l1"), step(u, 3.7, 4.3), 26);
    fade($("#sh-l2"), step(u, 4.2, 4.8), 26);
    capDraw("sh-cap", u, 6.7);
  },
  `<div id="sh-all" class="abs" style="inset:0">
    <div id="sh-head" class="big" style="top:84px;font-size:104px">Just Shipped</div>
    <div id="sh-sub" class="big" style="top:206px;font-size:44px;font-weight:500;letter-spacing:-.02em;color:var(--muted)">Solved for your unsolved</div>
    <div class="abs" style="left:0;top:270px;width:1080px;height:470px;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)">
      <div id="sh-row" class="abs" style="left:0;top:85px;width:4000px;height:240px">${Array.from({ length: 10 }, (_, i) =>
        i === UN
          ? `<div id="sh-un" class="sh-slot abs" style="left:${i * (SLOT + SGAP)}px;top:0;width:${SLOT}px;height:240px;border-radius:20px;background:#fff;border:2px solid var(--edge);z-index:2"><svg class="abs" style="left:77px;top:26px;width:116px;height:116px;overflow:visible" viewBox="0 0 40 40" fill="none" stroke-linecap="round"><path id="sh-ring" d="${RING}" stroke="#1f4e79" stroke-width="4.5"/><circle id="sh-dot" cx="31.5" cy="8.5" r="4.2" fill="#c8741a"/></svg><b class="abs" style="left:0;right:0;top:158px;text-align:center;font-size:36px;font-weight:700;letter-spacing:-.02em">unsolved</b></div>`
          : `<div class="sh-slot abs" style="left:${i * (SLOT + SGAP)}px;top:0;width:${SLOT}px;height:240px;border-radius:20px;border:4px dashed #cdd5de;color:#8a95a3;font-size:72px;font-weight:300;display:flex;align-items:center;justify-content:center">+</div>`).join("")}</div>
    </div>
    <div id="sh-l1" class="big" style="top:720px;font-size:46px;letter-spacing:-.025em">Built something that solves a problem?</div>
    <div id="sh-l2" class="big" style="top:792px;font-size:40px;font-weight:600;letter-spacing:-.02em;color:var(--accent)">The first 5 listings are free.</div>
    ${capBlock("sh-cap", "Show the world what you built")}
  </div>`,
);
