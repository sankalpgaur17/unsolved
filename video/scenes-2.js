// ---- Scene 3: "onsolved ?" morphs into the logo (10-15s), then an iris opens the next scene.
const RING = "M20 5a15 15 0 1 0 14.2 10";
const LOGO = { size: 300, left: 390, top: 230 }; // final mark box on the stage
const dotAt = (x, y, r) => ({ x, y, r });
// The morph is shared by the reveal (scene 3) and the closing beat. `p` prefixes element ids,
// `uu` is the scene-3 clock: morph 1.0-2.6, wordmark settles by 3.0.
const U_W = 0.56, O_W = 0.567; // letter widths in em
const logoHtml = (p, iris, first = "o") => `<div id="${p}word" class="big" style="top:400px;font-size:150px;font-weight:600">${first === "u" ? `<span id="${p}first" style="display:inline-block;text-align:center">u</span>` : "o"}nsolved</div>
   <svg id="${p}mark" class="abs" style="width:160px;height:160px;left:780px;top:398px;transform-origin:50% 50%" viewBox="0 0 40 40" fill="none" stroke-linecap="round" stroke-linejoin="round">
     <path id="${p}hook" d="${Q_HOOK}" stroke="#1f4e79" stroke-width="4.5" pathLength="100" stroke-dasharray="100"/>
     <path id="${p}ring" d="${RING}" stroke="#1f4e79" stroke-width="4.5"/>
     <circle id="${p}dot" cx="20" cy="34" r="2.6" fill="#c8741a"/>
   </svg>` + (iris ? `<div id="${p}iris" class="abs" style="inset:0;background:#fff;clip-path:circle(0px at 50% 50%)"></div>` : "");
function logoMorph(p, uu) {
  const m = step(uu, 1.0, 2.6, ease.inOut), mark = $("#" + p + "mark"), ring = $("#" + p + "ring"), hook = $("#" + p + "hook"), dot = $("#" + p + "dot");
  const L = ring.getTotalLength();
  // The mark box glides from the right of the wordmark to the centre while growing.
  const size = lerp(160, LOGO.size, m);
  mark.style.width = mark.style.height = size + "px";
  mark.style.left = lerp(780, LOGO.left, m) + "px";
  mark.style.top = lerp(398, LOGO.top, m) + "px";
  // The "?" hook retracts as the ring draws itself.
  const hk = step(uu, 1.0, 1.9, ease.inOut);
  hook.setAttribute("stroke-dashoffset", String(100 * hk));
  hook.style.opacity = hk >= 0.97 ? 0 : 1; // a zero-length dash would still leave a round-cap dot
  ring.style.strokeDasharray = String(L);
  ring.style.strokeDashoffset = String(L * (1 - step(uu, 1.25, 2.5, ease.inOut)));
  // The "?" dot is the logo's amber dot: it travels from the "?" position to the logo position and pops on arrival.
  const k = step(uu, 1.0, 2.4, ease.inOut);
  dot.setAttribute("cx", lerp(20, 31.5, k));
  dot.setAttribute("cy", lerp(34, 8.5, k));
  dot.setAttribute("r", lerp(2.6, 4.2, k) * (1 + 0.28 * Math.sin(Math.PI * clamp((uu - 2.4) / 0.6))));
  // Wordmark: wide and beside the "?" first, then it sits under the mark like a lockup.
  const w = step(uu, 1.0, 3.0, ease.inOut), word = $("#" + p + "word");
  word.style.transform = `translate(${lerp(-100, 0, w)}px, ${lerp(0, 235, w)}px) scale(${lerp(1, 0.72, w)})`;
  word.style.opacity = step(uu, 0, 0.5);
  // In the closing beat the "u" rolls out and an "o" rolls in while the ring closes: unsolved becomes onsolved.
  const first = $("#" + p + "first");
  if (first) {
    const out = step(uu, 1.5, 1.85, ease.inOut), into = step(uu, 1.85, 2.3, ease.out), turned = uu >= 1.85;
    first.textContent = turned ? "o" : "u";
    first.style.width = lerp(U_W, O_W, step(uu, 1.5, 2.3, ease.inOut)) + "em";
    first.style.opacity = turned ? into : 1 - out;
    first.style.transform = `translateY(${turned ? lerp(0.55, 0, into) : -0.55 * out}em)`;
  }
  mark.style.opacity = step(uu, 0, 0.5);
  mark.style.transform = `scale(${lerp(0.94, 1, step(uu, 0, 0.5))})`;
}
scene(
  "logo", 10, 15,
  (u) => {
    logoMorph("l-", u);
    // Iris: a white disc grows out of the dot to cover the stage for the next scene (from 14.4s).
    const dx = LOGO.left + (31.5 / 40) * LOGO.size, dy = LOGO.top + (8.5 / 40) * LOGO.size;
    $("#l-iris").style.clipPath = `circle(${1100 * step(u, 4.4, 5.0, ease.inOut)}px at ${dx}px ${dy}px)`;
  },
  logoHtml("l-", true),
);
// The film ends on a question and an invitation: "What's your unsolved ?" then the "?" becomes the logo, the "u" an "o", and the hook and a join call land.
const END0 = 65.0; // story time, like every time in the older scene files; T() turns it into film time
scene(
  "end", T(END0), DURATION,
  (u) => {
    // morph clock: the lockup fades in at 0.5-1.0 (local), the "?" becomes the logo 1.5-3.1, wordmark settled by 3.5
    logoMorph("e-", u - 0.5);
    const ask = $("#e-ask"), ap = step(u, 0.15, 0.75), gone = step(u, 1.4, 1.9);
    ask.style.opacity = ap * (1 - gone);
    ask.style.transform = `translateY(${lerp(30, 0, ap) - 20 * gone}px)`;
    // The lockup moves up a little to make room for the hook.
    $("#e-all").style.transform = `translateY(${-90 * step(u, 3.0, 3.8, ease.inOut)}px)`;
    [3.4, 3.95].forEach((at, i) => {
      const h = step(u, at, at + 0.55, ease.out), line = $("#e-h" + i);
      line.style.opacity = h;
      line.style.transform = `translateY(${lerp(26, 0, h)}px)`;
    });
    const j = step(u, 4.7, 5.4, ease.spring), pill = $("#e-join");
    pill.style.opacity = step(u, 4.7, 5.1);
    pill.style.transform = `translateY(${lerp(40, 0, j)}px) scale(${lerp(0.9, 1, j)})`;
    pill.style.boxShadow = `0 ${10 + 6 * Math.sin(Math.min(u, 6) * 2.4)}px ${30 + 12 * Math.sin(Math.min(u, 6) * 2.4)}px rgba(31, 78, 121, 0.28)`;
  },
  `<div id="e-all" class="abs" style="inset:0">` + logoHtml("e-", false, "u") +
    `<div id="e-ask" class="big" style="top:250px;font-size:76px;font-weight:600;opacity:0">What's your</div>
   <div id="e-h0" class="big" style="top:838px;font-size:56px;font-weight:600;letter-spacing:-.03em;opacity:0">Post your unsolved <span style="color:var(--accent)">onsolved.</span></div>
   <div id="e-h1" class="big" style="top:908px;font-size:56px;font-weight:600;letter-spacing:-.03em;opacity:0">Find a solved <span style="color:var(--accent)">onsolved.</span></div>
   <div id="e-join" class="pill" style="left:350px;top:1016px;width:380px;height:92px;background:var(--accent);color:#fff;font-size:40px;opacity:0"><span>Join onsolved</span><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="margin-left:12px"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div></div>`,
);
