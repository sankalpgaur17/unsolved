// The home page around the feed: its tabs, search, filters and the column of trending problems and topics.
let limit = 9,
  lastFilter,
  allTopics = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const face = (p) => p.score + p.counts.face;
const trending = (p) =>
  face(p) + 2 * p.comments.length + p.counts.urgent + p.counts.interest;
function discovery(pub, rows, q, similar) {
  const key = js([filters, openState, mode, q]);
  if (lastFilter !== key) limit = 9;
  lastFilter = key;
  const n = rows.length + " problem" + (rows.length === 1 ? "" : "s");
  $("#count").textContent = similar
    ? "No exact match. These are the closest problems."
    : n;
  $("#count").hidden = !q && !openState && !Object.keys(filters).length;
  $("#view-home").classList.toggle("searching", !!q);
  $("#more").hidden = rows.length <= limit;
  $("#tabs").innerHTML = [
    "Trending",
    "Latest",
    "Most faced",
    ...(d.self ? ["Following"] : []),
  ]
    .map((t) =>
      btn("", t, `tab('${t}')`, "tab " + active(t === mode)).replace(
        "<button",
        `<button aria-pressed="${t === mode}"`,
      ),
    )
    .join("");
  $("#trending").innerHTML = [...pub]
    .sort((a, b) => face(b) - face(a))
    .slice(0, 4)
    .map(
      (p) =>
        `<li><a href="/problems/${p.id}" onclick="if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey){event.preventDefault();detail('${p.id}')}">${esc(p.title)}<small>${face(p) ? `${face(p)} ${face(p) === 1 ? "person faces" : "people face"} this` : esc(p.category)}</small></a></li>`,
    )
    .join("");
  $("#topics").innerHTML = (allTopics ? cats : cats.slice(0, 7))
    .map((c) => {
      const on = filters.category === c;
      return btn(
        "",
        esc(c),
        on ? "delete filters.category;draw()" : `category(${js(c)})`,
        active(on),
      ).replace("<button", `<button aria-pressed="${on}"`);
    })
    .join("");
  $("#topics-more").textContent = allTopics ? "Fewer topics" : "All topics";
}
function browse() {
  if (!$("#view-home")) {
    // Chosen on another page: the home page picks it up from the address.
    const { category: topic, tag } = filters;
    location.assign(
      "/" + (topic || tag ? "?" + new URLSearchParams(topic ? { topic } : { tag }) : ""),
    );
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
        open: [...feed.open],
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
  const form = dlg.querySelector("form");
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
$("#feedback").onclick = () => gate(feedbackForm);
document
  .querySelectorAll("[data-post]")
  .forEach((b) => (b.onclick = () => d && startPost()));
$("#clearSearch").onclick = () => {
  setQuery("");
  if (d) draw();
  $("#query").focus();
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !dlg.open &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.target.closest("input,textarea,select,[contenteditable]")
  ) {
    e.preventDefault();
    $("#query").focus();
  }
});
$("#find").onsubmit = (e) => {
  if (!$("#query").value.trim()) return e.preventDefault();
  if (!$("#view-home")) return; // opens the home page with the search
  e.preventDefault();
  $("#query").blur(); // puts a phone's keyboard away
};
if ($("#view-home")) {
  $("#filterBtn").onclick = () => d && filterBox();
  $("#more").onclick = () => {
    limit += 9;
    draw();
  };
  $("#trending-more").onclick = () => {
    if (!d) return;
    setQuery("");
    clearFilters();
    tab("Most faced");
    browse();
  };
  $("#topics-more").onclick = () => {
    allTopics = !allTopics;
    if (d) draw();
  };
  $("#query").oninput = () => {
    if (!$("#query").value) setQuery("");
    if (!d) return;
    draw();
    scrollTo({ top: 0, behavior: "instant" });
  };
}
const returnedFeed = $("#view-home") && history.state?.feed;
if (returnedFeed) {
  $("#query").value = returnedFeed.query;
  mode = returnedFeed.mode;
  filters = returnedFeed.filters;
  openState = returnedFeed.openState || "";
  returnedFeed.open?.forEach((id) => feed.open.add(id));
} else if ($("#view-home")) {
  const asked = new URLSearchParams(location.search);
  if (asked.get("q")) $("#query").value = asked.get("q");
  if (asked.get("topic")) filters.category = asked.get("topic");
  if (asked.get("tag")) filters.tag = asked.get("tag");
}
// A page prepared in the background (see the rules in layout.tsx) refreshes its data when it is shown.
if (document.prerendering)
  document.addEventListener(
    "prerenderingchange",
    () => api().then(welcome).catch(() => {}),
    { once: true },
  );
api()
  .then(() => {
    if (returnedFeed) {
      limit = returnedFeed.limit;
      draw();
      scrollTo(0, returnedFeed.y);
    }
    route();
    welcome();
  })
  .catch(() => {
    if ($("#list") && !$("#list").childElementCount)
      $("#list").innerHTML =
        "<article>Could not load problems. " +
        btn("rotate-cw", "Retry", "location.reload()") +
        "</article>";
    else toast("Live updates are unavailable. Refresh to try again.");
  });
