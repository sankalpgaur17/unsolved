// ---- Scene 6: the community closes around one problem (55-58.3s); scene "end" (scenes-2.js) finishes the film.
const PEOPLE = [["M", "#d6568f"], ["A", "#1f4e79"], ["L", "#2e9a62"], ["S", "#c8741a"], ["N", "#6b5bd6"], ["R", "#e4574c"], ["A", "#2a8aa6"]];
const CLOSE_PROBLEMS = [
  ["Fintech", FIN, "#0f8a8a"], ["Healthcare", PHARM, "#e4574c"], ["Technology", "Hostel Wi-Fi drops during exams", "#6b5bd6"], ["Education", "Students cannot find real project briefs", "#1f4e79"],
];
const CX = 540, CY = 470, RX = 420, RY = 290, AV = 88;
const avatarPos = (i, t) => {
  const p = step(t, 36.5 + 0.1 * i, 37.7 + 0.1 * i, ease.out);
  const ang = -Math.PI / 2 + (i * 2 * Math.PI) / PEOPLE.length + 0.22 * (t - 36.5) + lerp(1.4, 0, p);
  const k = lerp(2.2, 1, p); // fly in from beyond the edges
  return { p, x: CX + Math.cos(ang) * RX * k, y: CY + Math.sin(ang) * RY * k };
};
scene(
  "close", 36.4 + SH, 39.7 + SH,
  (u, t) => {
    t = clamp(t, 36.4 + SH, 39.7 + SH) - SH; // off-stage state must not depend on seek history
    const all = $("#cl-all"), e = step(t, 39.0, 39.5, ease.inOut);
    all.style.opacity = 1 - e;
    all.style.transform = `scale(${1 - 0.9 * e})`;
    // the central card cycles through problems from different sectors
    const idx = Math.floor(Math.max(0, t - 37.0) / 0.9) % CLOSE_PROBLEMS.length, [ctag, ctitle, ccol] = CLOSE_PROBLEMS[idx];
    $("#cl-tag").textContent = ctag;
    $("#cl-tag").style.color = ccol;
    $("#cl-tag").style.background = ccol + "1f";
    $("#cl-title").textContent = ctitle;
    const cp = step(t, 36.5, 37.1, ease.spring), card = $("#cl-card");
    card.style.opacity = step(t, 36.5, 36.9);
    card.style.transform = `scale(${lerp(0.5, 1, cp)})`;
    PEOPLE.forEach((_, i) => {
      const a = avatarPos(i, t), el = $("#av-" + i), ln = $("#ln-" + i), lp = step(t, 37.2 + 0.08 * i, 37.9 + 0.08 * i, ease.inOut);
      el.style.opacity = step(t, 36.5 + 0.1 * i, 36.9 + 0.1 * i);
      el.style.transform = `translate(${a.x - AV / 2}px, ${a.y - AV / 2}px) scale(${lerp(0.6, 1, a.p)})`;
      ln.setAttribute("x2", lerp(CX, a.x, lp));
      ln.setAttribute("y2", lerp(CY, a.y, lp));
    });
    const lg = step(t, 37.0, 37.6, ease.out), lgEl = $("#cl-legend");
    lgEl.style.opacity = lg;
    lgEl.style.transform = `translateY(${lerp(-24, 0, lg)}px)`;
    const h = $("#cl-head"), hp = step(t, 37.7, 38.3);
    h.style.opacity = hp;
    h.style.transform = `translateY(${lerp(30, 0, hp)}px)`;
  },
  `<div id="cl-all" class="abs" style="inset:0;transform-origin:${CX}px ${CY}px">
    <svg class="abs" style="left:0;top:0;width:1080px;height:1080px" stroke="#c3ccd8" stroke-width="3" stroke-linecap="round">${PEOPLE.map((_, i) => `<line id="ln-${i}" x1="${CX}" y1="${CY}" x2="${CX}" y2="${CY}"/>`).join("")}</svg>
    <div id="cl-card" class="card" style="left:${CX - 300}px;top:${CY - 95}px;width:600px;height:190px;padding:24px 32px;font-size:36px;font-weight:600;line-height:1.2;letter-spacing:-.02em;display:flex;flex-direction:column;justify-content:center;gap:10px;transform-origin:50% 50%"><div id="cl-tag" class="pill" style="position:relative;align-self:flex-start;height:44px;padding:0 20px;font-size:28px"></div><div id="cl-title"></div></div>
    ${PEOPLE.map(([c, col], i) => `<div id="av-${i}" class="abs" style="left:0;top:0;width:${AV}px;height:${AV}px;border-radius:50%;background:${col};color:#fff;font-weight:700;font-size:40px;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(20,24,31,.18)">${c}</div>`).join("")}
    <div id="cl-head" class="big" style="top:840px;font-size:64px"><div>A community that</div><div>solves problems.</div></div>
    <div id="cl-legend" class="abs" style="left:0;right:0;top:46px;display:flex;justify-content:center;gap:18px">${[["Hunters", "#1f4e79"], ["Solvers", "#2e9a62"], ["Seekers", "#c8741a"]].map(([n, c]) => `<div class="pill" style="position:relative;height:60px;padding:0 28px;font-size:34px;color:${c};background:#fff;border:2px solid ${c}">${n}</div>`).join("")}</div>
  </div>`,
);
