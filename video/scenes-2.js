// ---- Scene 3: "unsolved ?" morphs into the logo (10-15s), then an iris opens the next scene.
const RING = "M20 5a15 15 0 1 0 14.2 10";
const LOGO = { size: 300, left: 390, top: 230 }; // final mark box on the stage
const dotAt = (x, y, r) => ({ x, y, r });
scene(
  "logo", 10, 15,
  (u) => {
    // u: 0..5. Morph runs 1.0-2.6 (t 11-12.6); wordmark settles 2.6-3.6; iris from 4.4.
    const m = step(u, 1.0, 2.6, ease.inOut), mark = $("#l-mark"), ring = $("#ring"), hook = $("#l-hook"), dot = $("#l-dot");
    const L = ring.getTotalLength();
    // The mark box glides from the right of the wordmark to the centre while growing.
    const size = lerp(160, LOGO.size, m);
    mark.style.width = mark.style.height = size + "px";
    mark.style.left = lerp(780, LOGO.left, m) + "px";
    mark.style.top = lerp(398, LOGO.top, m) + "px";
    // The "?" hook retracts as the ring draws itself.
    const hk = step(u, 1.0, 1.9, ease.inOut);
    hook.setAttribute("stroke-dashoffset", String(100 * hk));
    hook.style.opacity = hk >= 0.97 ? 0 : 1; // a zero-length dash would still leave a round-cap dot
    ring.style.strokeDasharray = String(L);
    ring.style.strokeDashoffset = String(L * (1 - step(u, 1.25, 2.5, ease.inOut)));
    // The dot travels from the "?" dot to the logo dot, turns amber, and pops on arrival.
    const k = step(u, 1.0, 2.4, ease.inOut), pop = step(u, 2.4, 3.0, ease.spring);
    dot.setAttribute("cx", lerp(20, 31.5, k));
    dot.setAttribute("cy", lerp(34, 8.5, k));
    dot.setAttribute("r", lerp(2.6, 4.2, k) * (1 + 0.28 * Math.sin(Math.PI * clamp((u - 2.4) / 0.6))));
    dot.style.fill = lerpColor("#1f4e79", "#c8741a", step(u, 1.4, 2.4, ease.inOut));
    // Wordmark: wide and beside the "?" first, then it sits under the mark like a lockup.
    const w = step(u, 1.0, 3.0, ease.inOut), word = $("#l-word");
    word.style.transform = `translate(${lerp(-100, 0, w)}px, ${lerp(0, 235, w)}px) scale(${lerp(1, 0.72, w)})`;
    word.style.opacity = step(u, 0, 0.5);
    mark.style.opacity = step(u, 0, 0.5);
    mark.style.transform = `scale(${lerp(0.94, 1, step(u, 0, 0.5))})`;
    // Iris: a white disc grows out of the dot to cover the stage for the next scene.
    const dx = LOGO.left + (31.5 / 40) * LOGO.size, dy = LOGO.top + (8.5 / 40) * LOGO.size;
    const r = 1100 * step(u, 4.4, 5.0, ease.inOut);
    $("#l-iris").style.clipPath = `circle(${r}px at ${dx}px ${dy}px)`;
  },
  `<div id="l-word" class="big" style="top:400px;font-size:150px;font-weight:600">unsolved</div>
   <svg id="l-mark" class="abs" style="width:160px;height:160px;left:780px;top:398px;transform-origin:50% 50%" viewBox="0 0 40 40" fill="none" stroke-linecap="round" stroke-linejoin="round">
     <path id="l-hook" d="${Q_HOOK}" stroke="#1f4e79" stroke-width="4.5" pathLength="100" stroke-dasharray="100"/>
     <path id="ring" d="${RING}" stroke="#1f4e79" stroke-width="4.5"/>
     <circle id="l-dot" cx="20" cy="34" r="2.6" fill="#1f4e79"/>
   </svg>
   <div id="l-iris" class="abs" style="inset:0;background:#fff;clip-path:circle(0px at 50% 50%)"></div>`,
);
