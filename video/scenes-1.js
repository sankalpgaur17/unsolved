// Seconds the closing community + end scenes moved later when the walkthrough scenes were added.
const SH = 22.4;
// ---- Shared "?" mark, drawn in the logo's 40-unit coordinate system (same stroke as the logo).
const Q_HOOK = "M12 14 A8 8 0 1 1 20 22 V27";
const qMark = (id, color, style = "") =>
  `<svg id="${id}" class="abs" style="${style}" viewBox="0 0 40 40" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${Q_HOOK}" stroke="${color}" stroke-width="4.5"/><circle cx="20" cy="34" r="2.6" fill="#c8741a"/></svg>`;

// ---- Scene 1: "Problem is the problem."
const L1 = "Problem is", L2A = "the ", L2B = "problem.";
// Each segment is a typed span plus an invisible span holding the rest, so layout never shifts while typing.
const seg = (id) => `<span id="${id}"></span><span id="${id}r" style="opacity:0"></span>`;
const typeInto = (id, full, count) => {
  $("#" + id).textContent = full.slice(0, clamp(count, 0, full.length));
  $("#" + id + "r").textContent = full.slice(clamp(count, 0, full.length));
};
const HOOK = [
  ["Forum post", 50, 60, 10, 6], ["Group chat", 300, 120, -8, 8], ["Tweet", 590, 70, 9, -6], ["Google Doc", 840, 130, -10, 7],
  ["Email thread", 70, 800, 9, -8], ["PDF", 340, 860, -7, -6], ["Spreadsheet", 620, 810, 8, 7], ["Sticky note", 860, 760, -9, -9],
];
scene(
  "problem", 0, 4.2,
  (u) => {
    const total = L1.length + L2A.length + L2B.length;
    const n = Math.floor(step(u, 0.3, 1.8, (x) => x) * total);
    typeInto("p-l1", L1, n);
    typeInto("p-the", L2A, n - L1.length);
    const swap = step(u, 3.0, 3.5, ease.inOut), word = $("#p-wordwrap");
    typeInto("p-word", L2B, n - L1.length - L2A.length);
    word.style.opacity = 1 - swap;
    word.style.transform = `translateY(${-30 * swap}px)`;
    word.style.filter = `blur(${8 * swap}px)`;
    const q = $("#q-mark"), pop = step(u, 3.05, 3.7, ease.spring), out = 1 - step(u, 3.95, 4.2);
    q.style.opacity = Math.min(1, pop * 3) * out;
    q.style.transform = `scale(${lerp(0.3, 1, pop)}) rotate(${lerp(-18, 0, pop)}deg)`;
    $("#p-caret").style.opacity = u < 3.0 ? (Math.floor(u * 2.2) % 2 ? 0.2 : 1) : 0;
    // Hook for muted autoplay: loose cards already drift behind the first line from frame one.
    HOOK.forEach(([, x, y, dx, dy], i) => {
      const el = $("#hk-" + i), a = step(u, 0.0 + 0.06 * i, 0.5 + 0.06 * i), o = 1 - step(u, 2.9, 3.5);
      el.style.opacity = 0.75 * a * o;
      el.style.transform = `translate(${x + dx * u}px, ${y + dy * u}px) rotate(${dx * 0.5}deg)`;
    });
  },
  `${HOOK.map(([n], i) => `<div id="hk-${i}" class="bgc" style="left:0;top:0;opacity:0"><i style="width:55%;height:11px;background:#d5dbe3"></i><i></i><i style="width:60%"></i></div>`).join("")}<div id="p-wrap" class="big" style="top:372px;font-size:132px"><div style="display:table;margin:0 auto;text-align:left;white-space:nowrap"><div style="height:140px">${seg("p-l1")}</div><div style="position:relative;height:140px">${seg("p-the")}<span style="display:inline-block;position:relative;width:0;height:0">${qMark("q-mark", "#1f4e79", "width:210px;height:210px;left:-26px;top:-66px;transform-origin:50% 60%")}</span><span id="p-wordwrap" style="display:inline-block;position:relative">${seg("p-word")}</span><span id="p-caret" class="caret"></span></div></div></div>`,
);

// ---- Scene 2: scattered fragments
const FR = [
  ["Forum post", 60, 60], ["Google Doc", 780, 70], ["Group chat", 410, 560], ["Tweet", 70, 400],
  ["Email thread", 760, 880], ["Spreadsheet", 790, 420], ["PDF", 60, 760], ["Slack thread", 420, 900], ["Sticky note", 560, 730],
];
const rnd = rand(7);
const frDir = FR.map(() => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 24 - 12]);
scene(
  "scatter", 4, 10,
  (u) => {
    FR.forEach(([, x, y], i) => {
      const e = $("#fr" + i), enter = step(u, 0.2 + i * 0.09, 1.1 + i * 0.09, ease.out);
      const [dx, dy, rot] = frDir[i], drift = u * 34;
      e.style.opacity = enter * (1 - step(u, 5.3, 6.0));
      e.style.transform = `translate(${x + dx * drift}px,${y + dy * drift + (1 - enter) * 60}px) rotate(${rot * (0.4 + 0.1 * u)}deg)`;
      e.style.filter = `blur(${step(u, 5.2, 6.0) * 10}px)`;
    });
    const h = $("#s-head"), hin = step(u, 1.0, 1.7);
    h.style.opacity = hin * (1 - step(u, 5.4, 6.0));
    h.style.transform = `translateY(${(1 - hin) * 40}px)`;
    const e2 = $("#s-scatter"), ein = step(u, 3.5, 4.1, ease.spring);
    e2.style.opacity = Math.min(1, ein * 2) * (1 - step(u, 5.4, 6.0));
    e2.style.transform = `scale(${lerp(0.9, 1, ein)})`;
  },
  FR.map(([t], i) => `<div class="frag" id="fr${i}"><b>${t}</b><i style="width:90%"></i><i style="width:62%"></i></div>`).join("") +
    `<div id="s-head" class="big" style="top:230px;font-size:62px;white-space:nowrap"><div>Finding a problem worth solving</div><div>is getting difficult.</div></div><div id="s-scatter" class="big" style="top:620px;font-size:80px;color:#c8741a;white-space:nowrap;z-index:3">Everything is scattered.</div>`,
);
