let limit = 9,
  lastFilter,
  heroData,
  rotation,
  paused = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const face = (p) => p.score + p.counts.face;
const trending = (p) =>
  face(p) + 2 * p.comments.length + p.counts.urgent + p.counts.interest;
const state = (p) => stateTag(p);
function tile(p, index) {
  const go = `detail('${p.id}')`;
  const reactTo = (k) => `gate(()=>react('${p.id}','${k}',false))`;
  const help = p.owner
    ? btn("pencil", "Edit", `edit('${p.id}')`, "outline")
    : btn("", "Discuss", go, "primary");
  return `<article class="pc" data-id="${esc(p.id)}" style="animation-delay:${Math.min(index, 5) * 35}ms" onclick="if(!event.composedPath().some(el=>el.matches?.('a,button'))&&!getSelection().toString())${go}">
 <div><div class="meta">${btn("", esc(p.category), `category(${JSON.stringify(p.category)})`, "linkbtn")}${state(p)}${space}${btn("ellipsis", "", `options('${p.id}')`, "", "More actions")}</div>
 <h2><a href="/problems/${p.id}" onclick="if(!event.ctrlKey&&!event.metaKey){event.preventDefault();${go}}">${esc(p.title)}</a></h2>
 <p class="ex">${esc(p.body)}</p><div class="tags">${p.tags.map(tag).join("")}</div>
 <div class="meta stats">${btn("hand", "<b>" + face(p) + "</b> face this", reactTo("face"), active(p.active.includes("face")), "I face this too")}${btn("message-circle", p.comments.length + " comments", go, "", "Discussion")}</div>
 <div class="meta sub2">${byline(p)}${age(p)} ${esc(p.location)}</div></div>
 <div class="pc-side">${help}${btn("share-2", "", `share('${p.id}')`, "outline", "Share link")}${btn("bookmark", "", reactTo("save"), "outline " + active(p.active.includes("save")), "Save problem")}</div></article>`;
}
// Examples belong to the carousel only. They never become community posts.
const examples = [
  {
    category: "Education",
    title: "Finding a quiet place to study after class",
    body: "Our library fills up by noon. I spend my break walking between buildings looking for an empty desk.",
  },
  {
    category: "Environment",
    title: "Leftover food goes to waste after events",
    body: "We often have meals left after campus events. By the time we find a group that can collect them, the kitchen has closed.",
  },
  {
    category: "Transportation",
    title: "The last bus leaves before my shift ends",
    body: "My shift ends at 10 pm. The last bus leaves ten minutes earlier, and sharing a ride home takes a lot of coordination.",
  },
];
function slide(p, i) {
  if (examples.includes(p))
    return `<article class="sc example" data-pos="${i}">
 <div class="meta">${esc(p.category)}<span class="state open">Example</span></div>
 <h3>${esc(p.title)}</h3><p>${esc(p.body)}</p>
 <div class="meta">${btn("plus", "Share your problem", "gate(()=>edit())", "outline")}</div></article>`;
  return `<article class="sc" data-pos="${i}" onclick="detail('${p.id}')"><div class="meta">${esc(p.category)} ${state(p)}</div><h3><a href="/problems/${p.id}" onclick="event.preventDefault()">${esc(p.title)}</a></h3><p>${esc(p.body)}</p><div class="meta">${face(p)} face this · ${p.comments.length} comments</div></article>`;
}
function discovery(pub, rows) {
  const key = JSON.stringify([filters, openState, mode, $("#query").value]);
  if (lastFilter !== key) limit = 9;
  lastFilter = key;
  $("#count").textContent =
    rows.length + " problem" + (rows.length === 1 ? "" : "s");
  $("#more").hidden = rows.length <= limit;
  $("#tabs").innerHTML = [
    "Trending",
    "Latest",
    "Most faced",
    "Most discussed",
    "Saved",
  ]
    .map((t) =>
      btn(
        "",
        t,
        t === "Saved" ? "gate(()=>tab('Saved'))" : `tab('${t}')`,
        "tab " + active(t === mode),
      ),
    )
    .join("");
  $("#fcount").textContent = Object.keys(filters).length;
  $("#fcount").hidden = !Object.keys(filters).length;
  if (heroData === d) return;
  if (!heroData || heroData.me !== d.me) paused = !!preferences().stopSlides;
  heroData = d;
  $(".facts").innerHTML = [
    [pub.length, pub.length === 1 ? "Problem" : "Problems"],
    [pub.reduce((n, p) => n + p.comments.length, 0), "Comments"],
    [pub.filter((p) => p.status === "Solved").length, "Solved"],
  ]
    .map(([n, label]) => `<span><b>${n}</b> ${label}</span>`)
    .join("");
  const picks = [
    ...pub.sort((a, b) => !!b.tool - !!a.tool || trending(b) - trending(a)),
    ...examples,
  ].slice(0, 3);
  const el = $("#stack");
  clearInterval(rotation);
  el.innerHTML =
    picks.map(slide).join("") +
    '<div class="dots">' +
    picks
      .map(
        (p, i) =>
          `<button aria-label="Show ${examples.includes(p) ? "example" : "problem"} ${i + 1}"></button>`,
      )
      .join("") +
    '<button id="pause" aria-label="Pause rotation"></button></div>';
  let current = 0;
  const cards = el.querySelectorAll(".sc"),
    dots = el.querySelectorAll(".dots button:not(#pause)");
  function show(i) {
    current = i;
    cards.forEach((card, j) => {
      card.inert = i !== j;
      card.dataset.pos = (j - i + cards.length) % cards.length;
    });
    dots.forEach((dot, j) => dot.setAttribute("aria-current", i === j));
  }
  show(0);
  dots.forEach((dot, i) => (dot.onclick = () => show(i)));

  const pause = $("#pause");
  function paint() {
    pause.setAttribute(
      "aria-label",
      paused ? "Resume rotation" : "Pause rotation",
    );
    pause.innerHTML = icon(paused ? "play" : "pause");
    el.classList.toggle("paused", paused);
    icons();
  }
  pause.onclick = () => {
    paused = !paused;
    paint();
  };
  paint();
  rotation = setInterval(() => {
    if (
      !paused &&
      !reduced.matches &&
      !document.hidden &&
      !dlg.open &&
      !el.matches(":hover") &&
      !el.querySelector(".sc:focus-within")
    )
      show((current + 1) % cards.length);
  }, 4500);
}
function browse() {
  if (!$("#view-home")) {
    location.assign("/#problems");
    return;
  }
  $("#problems").scrollIntoView({
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
function openRoute(id) {
  if ($("#public-reader")) return true;
  const full =
    location.hash === "#problem/" + id ||
    (dlg.classList.contains("reader") && dlg.open);
  const hash = (full ? "#problem/" : "#panel/") + id;
  const direct = location.hash === hash || location.hash === "#" + id;
  const from =
    history.state?.from ||
    (direct ? location.pathname : location.pathname + location.hash);
  history[direct || history.state?.problem ? "replaceState" : "pushState"](
    { problem: id, from },
    "",
    hash,
  );
  return full;
}
function expandProblem(id) {
  // Keep the feed's state with this history entry when returning from a full page.
  history.replaceState(
    {
      ...history.state,
      feed: {
        query: $("#query").value,
        filters,
        openState,
        mode,
        limit,
        y: scrollY,
      },
    },
    "",
  );
  location.assign("/problems/" + encodeURIComponent(id));
}
function route() {
  if (dlg.open) dlg.close();
  const hash = location.hash.slice(1);
  if ($("#public-reader")) {
    detail($("#public-reader").dataset.id);
    // Arriving by link: do not leave the close button looking selected.
    document.activeElement?.matches('dialog [aria-label="Close"]') &&
      document.activeElement.blur();
    return;
  }
  if (hash === "how") {
    location.replace("/how-it-works");
    return;
  }
  if (hash === "about") {
    location.replace("/about");
    return;
  }
  if (!$("#view-home")) return;
  if (hash === "top") scrollTo(0, 0);
  else if (hash === "problems") document.getElementById(hash).scrollIntoView();
  else if (hash && d) {
    const id = hash.replace(/^(panel|problem)\//, "");
    if (hash.startsWith("panel/")) detail(id);
    else if (post(id)) location.replace("/problems/" + encodeURIComponent(id));
  }
}
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", (e) => {
  if (e.persisted && d) route();
});
function wireEditor(key, anonymous) {
  const form = $("form");
  const status = $("#autosave");
  const preview = () => {
    const f = form.elements;
    $("#preview article").innerHTML =
      `<small>${esc(f.category.value)} · ${anonymous || f.anon?.checked ? "Anonymous" : esc(d.self.name)}</small><h3>${esc(f.title.value || "Your title")}</h3><p>${esc(f.body.value)}</p>`;
  };
  try {
    const draft = JSON.parse(sessionStorage.getItem(key));
    if (draft) {
      for (const field of form.elements)
        if (field.name && Object.hasOwn(draft, field.name)) {
          if (field.type === "checkbox") field.checked = true;
          else field.value = draft[field.name];
        }
      status.textContent = "Draft restored from this tab";
    }
  } catch {}
  preview();
  form.oninput = () => {
    preview();
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify(Object.fromEntries(new FormData(form))),
      );
      status.textContent = "Draft saved in this tab";
    } catch {
      status.textContent = "Automatic saving unavailable";
    }
  };
}
$("#theme").onclick = theme;
$("#feedback").onclick = () => gate(feedbackForm);
document
  .querySelectorAll("[data-post]")
  .forEach((b) => (b.onclick = () => d && gate(() => edit())));
document
  .querySelectorAll("[data-topic]")
  .forEach((b) => (b.onclick = () => d && category(b.dataset.topic)));
if ($("#view-home")) {
  $("#filterBtn").onclick = () => d && filterBox();
  $("#randomBtn").onclick = () => d && randomPost();
  $("#more").onclick = () => {
    limit += 9;
    draw();
  };
  $("#clearSearch").onclick = () => {
    $("#query").value = "";
    if (d) draw();
    $("#query").focus();
  };
  $("#query").oninput = () => {
    if (d) draw();
  };
  $("#q").oninput = () => {
    $("#query").value = $("#q").value;
    if (d) draw();
  };
  $("#go").onclick = () => openSearch($("#q").value);
  $("#q").onkeydown = (e) => {
    if (e.key === "Enter") openSearch($("#q").value);
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      !dlg.open &&
      !$("#view-home").hidden &&
      !e.target.matches("input,textarea,select")
    ) {
      e.preventDefault();
      $("#query").focus();
    }
  });
}
const returnedFeed = $("#query") && history.state?.feed;
if (returnedFeed) {
  $("#query").value = returnedFeed.query;
  mode = returnedFeed.mode;
  filters = returnedFeed.filters;
  openState = returnedFeed.openState || "";
}
// A page prepared in the background (see the rules in layout.tsx) refreshes its data when it is shown.
if (document.prerendering)
  document.addEventListener("prerenderingchange", () => api().catch(() => {}), {
    once: true,
  });
api()
  .then(() => {
    if (returnedFeed) {
      limit = returnedFeed.limit;
      draw();
      scrollTo(0, returnedFeed.y);
    }
    route();
  })
  .catch(() => {
    if ($("#list") && !$("#list").childElementCount)
      $("#list").innerHTML =
        "<article>Could not load problems. " +
        btn("rotate-cw", "Retry", "location.reload()") +
        "</article>";
    else toast("Live updates are unavailable. Refresh to try again.");
  });
