// The problem feed: posts with their discussion inside them, and the box to post from the page.
const feed = {
    open: new Set(), // posts whose discussion is showing
    full: new Set(), // posts with the whole description showing
    all: new Set(), // discussions showing every comment
    oldest: new Set(), // discussions sorted oldest first
    replying: new Map(), // post id -> comment id being replied to
    drafts: new Map(), // unsent text, so redrawing the list never loses it
  },
  SHOWN = 3;
const draftKey = (id, parent) => id + ":" + (parent || "");
const js = (v) => JSON.stringify(v);
const logo = '<img class="mark" src="/logo.svg" alt="">';
function facePic(x, starter) {
  return x
    ? `<button type="button" class="fp-pic" tabindex="-1" aria-hidden="true" onclick="${esc(`profile(${js(x.i)})`)}">${avatar(x)}</button>`
    : `<span class="fp-pic">${starter ? logo : icon("user")}</span>`;
}
const nameLine = (x, other) =>
  x
    ? btn("", `<b>${esc(x.name)}</b>`, `profile(${js(x.i)})`, "person") +
      `<span class="at">@${esc(x.handle)}</span>`
    : `<b class="noname">${other}</b>`;
function tile(p) {
  const open = feed.open.has(p.id),
    toggle = `toggleThread('${p.id}')`,
    reactTo = (k) => `gate(()=>react('${p.id}','${k}',false))`,
    face = p.score + p.counts.face,
    replies = p.comments.length,
    topic = p.category.replace(/[^\p{L}\p{N}]/gu, "");
  return `<article class="fp" data-id="${esc(p.id)}">${facePic(p.person, p.starter)}<div class="fp-main">
<div class="fp-who">${nameLine(p.person, p.starter ? "onsolved team" : "Anonymous")}<span class="ago">${age(p)}</span>${btn("ellipsis", "", `options('${p.id}')`, "dotmenu", "More actions")}</div>
<h2><a href="/problems/${p.id}" onclick="if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey){event.preventDefault();${toggle}}">${esc(p.title)}</a></h2>
<p class="fp-text${open || feed.full.has(p.id) ? "" : " short"}">${esc(p.body)}</p>${btn("", "Show more", `showAll('${p.id}')`, "fp-more")}
<div class="fp-tags">${btn("", "#" + esc(topic), `category(${js(p.category)})`, "tag", "Topic: " + p.category)}${p.tags
    .filter((t) => t.toLowerCase() !== topic.toLowerCase())
    .map(tag)
    .join("")}${p.location ? `<span>${esc(p.location)}</span>` : ""}</div>
<div class="fp-bar">${btn("message-circle", replies ? `<b>${replies}</b><span class="wide"> ${replies === 1 ? "reply" : "replies"}</span>` : "<span>Reply</span>", toggle, "talk " + active(open), "Discussion").replace("<button", `<button aria-expanded="${open}"`)}${btn("hand", `<span>I face this</span><b>${face}</b>`, reactTo("face"), "face " + active(p.active.includes("face")), "I face this too")}${p.owner && p.anon ? "" : btn("hammer", building(p), reactTo("interest"), "build " + active(p.active.includes("interest")), "Build this")}${space}${btn("bookmark", "", reactTo("save"), active(p.active.includes("save")), "Save problem")}${btn("share-2", "", `share('${p.id}')`, "", "Share link")}</div>
${open ? discussion(p) : ""}</div></article>`;
}
function commentBox(id, parent, hint) {
  return `<form class="cbox" onsubmit="event.preventDefault();sendComment(${esc(js(id))},${esc(js(parent || ""))})"><span class="fp-pic">${d.self ? avatar(d.self) : icon("user")}</span><div><textarea rows="1" maxlength="3000" data-draft="${esc(draftKey(id, parent))}" placeholder="${esc(hint)}" aria-label="${esc(hint)}">${esc(feed.drafts.get(draftKey(id, parent)))}</textarea><button class="primary">Reply</button></div></form>`;
}
function discussion(p) {
  const byId = new Map(p.comments.map((c) => [c.id, c])),
    // Every reply belongs to the comment that started it, however deep it is.
    rootOf = (c) => {
      const seen = new Set();
      while (byId.has(c.parent) && !seen.has(c.id)) {
        seen.add(c.id);
        c = byId.get(c.parent);
      }
      return c;
    },
    oldest = feed.oldest.has(p.id),
    byTime = [...p.comments].sort((a, b) => a.time - b.time),
    roots = byTime.filter((c) => rootOf(c) === c),
    replyingTo = feed.replying.get(p.id);
  if (!oldest) roots.reverse();
  const shown = feed.all.has(p.id) ? roots : roots.slice(0, SHOWN),
    hidden = roots.length - shown.length;
  const name = (c) => (c.person ? c.person.name : "Anonymous Author");
  const one = (c, root, inside = "") => {
    const to = root !== c && c.parent !== root.id && byId.get(c.parent);
    return `<div class="cm${inside ? " joined" : ""}" data-c="${esc(c.id)}">${facePic(c.person)}<div><div class="fp-who">${nameLine(c.person, "Anonymous Author")}<span class="ago">${age(c)}</span></div>${to ? `<small>Replying to ${esc(name(to))}</small>` : ""}<p>${esc(c.text)}</p><div class="cm-acts">${btn("", "Reply", `replyTo('${p.id}','${c.id}')`)}${c.mine ? "" : btn("flag", "", `gate(()=>report('${p.id}','${c.id}'))`, "", "Report comment")}</div>${inside}</div></div>`;
  };
  return `<div class="thread">
${credits(p)}
${commentBox(p.id, "", "Share an idea or ask a question")}
${
  roots.length
    ? `<div class="thread-head"><b>${p.comments.length} ${p.comments.length === 1 ? "reply" : "replies"}</b>${space}${["Newest", "Oldest"].map((t, i) => btn("", t, `sortThread('${p.id}',${!!i})`, !!i === oldest ? "on" : "").replace("<button", `<button aria-pressed="${!!i === oldest}"`)).join("")}</div>`
    : ""
}${shown
    .map((r) => {
      const replies = byTime.filter((c) => c !== r && rootOf(c) === r),
        target = byId.get(replyingTo),
        box = target && rootOf(target) === r;
      return one(
        r,
        r,
        replies.map((c) => one(c, r)).join("") +
          (box ? commentBox(p.id, target.id, "Reply to " + name(target)) : ""),
      );
    })
    .join("")}${hidden ? btn("", `Show ${hidden} ${oldest ? "newer" : "older"} ${hidden === 1 ? "reply" : "replies"}`, `showComments('${p.id}')`, "fp-link") : ""}</div>`;
}
// Text boxes grow with what is typed.
function grow(el) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}
function settle(root) {
  root.querySelectorAll(".cbox textarea").forEach(grow);
  root.querySelectorAll(".fp-text").forEach((t) => {
    t.nextElementSibling.hidden = !(
      t.classList.contains("short") && t.scrollHeight > t.clientHeight + 2
    );
  });
}
// Runs a redraw and puts the cursor back where it was.
function keepPlace(redraw) {
  const el = document.activeElement,
    article = el?.closest?.("#list .fp"),
    draft = el?.dataset?.draft,
    label = el?.getAttribute?.("aria-label"),
    comment = el?.closest?.(".cm")?.dataset.c,
    at = draft && [el.selectionStart, el.selectionEnd],
    id = article?.dataset.id;
  redraw();
  settle($("#list"));
  if (!id || el.isConnected) return;
  let scope = document.querySelector(`#list .fp[data-id="${CSS.escape(id)}"]`);
  if (!draft && comment)
    scope = scope?.querySelector(`.cm[data-c="${CSS.escape(comment)}"]`);
  const next = scope?.querySelector(
    draft
      ? `[data-draft="${CSS.escape(draft)}"]`
      : `[aria-label="${CSS.escape(label || "")}"]`,
  );
  next?.focus({ preventScroll: true });
  if (next && at) next.setSelectionRange(...at);
}
function redrawPost(id) {
  const el = document.querySelector(`#list .fp[data-id="${CSS.escape(id)}"]`);
  if (el && post(id))
    keepPlace(() => {
      el.outerHTML = tile(post(id));
      icons();
    });
}
function toggleThread(id) {
  if (!feed.open.delete(id)) feed.open.add(id);
  redrawPost(id);
}
function showAll(id) {
  feed.full.add(id);
  redrawPost(id);
}
function showComments(id) {
  feed.all.add(id);
  redrawPost(id);
}
function sortThread(id, oldest) {
  feed.oldest[oldest ? "add" : "delete"](id);
  redrawPost(id);
}
function replyTo(id, comment) {
  if (feed.replying.get(id) === comment) feed.replying.delete(id);
  else feed.replying.set(id, comment);
  redrawPost(id);
  document
    .querySelector(`#list [data-draft="${CSS.escape(draftKey(id, comment))}"]`)
    ?.focus();
}
const sending = new Set();
function sendComment(id, parent) {
  const key = draftKey(id, parent);
  if (!feed.drafts.get(key)?.trim())
    return document
      .querySelector(`#list [data-draft="${CSS.escape(key)}"]`)
      ?.focus();
  gate(async () => {
    if (sending.has(key)) return;
    sending.add(key);
    try {
      await api({
        op: "comment",
        id,
        text: feed.drafts.get(key).trim(),
        ...(parent ? { parent } : {}),
      });
      feed.drafts.delete(key);
      if (parent) feed.replying.delete(id);
      else if (feed.oldest.has(id)) feed.all.add(id);
      redrawPost(id);
      maybeAskFeedback("comment");
    } catch {
      // The message is already on screen; the text stays in the box.
    } finally {
      sending.delete(key);
    }
  });
}
document.addEventListener("input", (e) => {
  if (!e.target.dataset?.draft) return;
  feed.drafts.set(e.target.dataset.draft, e.target.value);
  grow(e.target);
});
addEventListener("resize", () => $("#list") && settle($("#list")));

// Anything written with # is a tag. "#1", "C#6" and links with a # are not.
const tagPattern =
  /(?<![\p{L}\p{N}\p{M}_&#/])#(?=[\p{N}_-]*\p{L})([\p{L}\p{N}\p{M}_]+(?:-[\p{L}\p{N}\p{M}_]+)*)/gu;
function tagsIn(text) {
  const found = new Map();
  for (const [, t] of text.matchAll(tagPattern))
    if (!found.has(t.toLowerCase())) found.set(t.toLowerCase(), t.slice(0, 30));
  return [...found.values()];
}
// Tags typed after the last sentence are shown under the post, so they leave the description.
function withoutLastTags(text) {
  const last = [...text.matchAll(tagPattern)];
  let end = text.trimEnd().length;
  while (last.length) {
    const m = last.pop();
    if (m.index + m[0].length !== end) break;
    end = text.slice(0, m.index).replace(/[\s,]+$/, "").length;
  }
  return text.slice(0, end).trim();
}
const composer = $("#composer");
function composerValues() {
  const f = composer.elements;
  return {
    title: f.title.value.trim(),
    body: f.body.value,
    category: f.category.value,
    anon: f.anon.checked,
  };
}
function paintComposer() {
  const f = composer.elements,
    v = composerValues();
  for (const el of [f.title, f.body]) {
    el.previousElementSibling.innerHTML =
      esc(el.value).replace(/\n$/, "\n ") || " ";
  }
  // Colour the tags in the copy that sits behind the text box.
  let from = 0,
    html = "";
  for (const m of v.body.matchAll(tagPattern)) {
    html += esc(v.body.slice(from, m.index)) + "<b>" + esc(m[0]) + "</b>";
    from = m.index + m[0].length;
  }
  const copy = f.body.previousElementSibling;
  copy.innerHTML = html + esc(v.body.slice(from)) + " ";
  // While empty, the hint sets the height.
  if (!v.body) copy.textContent = f.body.placeholder;
  copy.classList.toggle("hint", !v.body);
  composer.classList.toggle(
    "ready",
    !!v.title,
  );
  if (v.title || v.body) composer.classList.add("used");
  const who = v.anon ? null : d?.self;
  $("#composer-pic").innerHTML = who ? avatar(who) : icon("user");
  $("#composer-topic").textContent = v.category || "Add topic";
  $("#composer-topic").parentElement.classList.toggle("on", !!v.category);
  icons();
  try {
    sessionStorage.setItem("unsolved-composer", js(v));
  } catch {}
}
function clearComposer() {
  composer.reset();
  composer.classList.remove("used");
  composer.querySelector(".error").textContent = "";
  paintComposer();
}
function focusComposer() {
  composer.classList.add("used");
  composer.elements.title.focus({ preventScroll: true });
  composer.scrollIntoView({
    block: "center",
    behavior: reducedMotion() ? "instant" : "smooth",
  });
}
const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
// The one way to start a problem: the box when it is on this page, the full form elsewhere.
const startPost = () => (composer ? focusComposer() : gate(() => edit()));
function drawComposer() {
  if (!composer) return;
  const select = composer.elements.category,
    chosen = select.value || composer.dataset.topic || "";
  if (select.options.length !== cats.length + 1)
    select.innerHTML = ["", ...cats]
      .map((c) => `<option value="${esc(c)}">${esc(c || "Add topic")}</option>`)
      .join("");
  select.value = chosen;
  delete composer.dataset.topic;
  paintComposer();
}
function publishComposer() {
  const f = composer.elements,
    v = composerValues(),
    body = withoutLastTags(v.body),
    tags = tagsIn(v.title + "\n" + v.body),
    stop = (message, el) => {
      composer.querySelector(".error").textContent = message;
      el.focus();
    };
  if (!v.title) return stop("Add a title for your problem.", f.title);
  if (!body) return stop("Describe the problem in a sentence or two.", f.body);
  if (!v.category) return stop("Choose a topic.", f.category);
  if (tags.length > 5)
    return stop(`Use up to five tags. You have ${tags.length}.`, f.body);
  composer.querySelector(".error").textContent = "";
  gate(async () => {
    if (sending.has("post")) return;
    sending.add("post");
    const restore = busy(composer.querySelector(".primary"));
    try {
      await api({
        op: "post",
        title: v.title,
        body,
        category: v.category,
        tags: tags.join(", "),
        ...(v.anon ? { anon: "on" } : {}),
      });
      clearComposer();
      // Show the new problem right under the box.
      setQuery("");
      clearFilters();
      tab("Latest");
      toast("Published");
      maybeAskFeedback("problem");
    } catch {
      // The message is already on screen; the text stays in the box.
    } finally {
      restore();
      sending.delete("post");
    }
  });
}
// The full form has status, location and drafts. It opens with whatever is already typed.
function composerOptions() {
  gate(() => {
    const v = composerValues();
    if (v.title || v.body.trim())
      try {
        sessionStorage.setItem(
          "unsolved-draft:" + d.me + ":new",
          js({
            title: v.title,
            body: withoutLastTags(v.body),
            category: v.category,
            tags: tagsIn(v.title + "\n" + v.body).join(", "),
            ...(v.anon ? { anon: "on" } : {}),
          }),
        );
        clearComposer();
      } catch {}
    edit();
  });
}
if (composer) {
  composer.classList.add("live");
  try {
    const v = JSON.parse(sessionStorage.getItem("unsolved-composer"));
    const f = composer.elements;
    if (v && !f.title.value && !f.body.value) {
      f.title.value = v.title;
      f.body.value = v.body;
      f.anon.checked = v.anon;
      composer.dataset.topic = v.category;
    }
  } catch {}
  composer.oninput = () => {
    composer.querySelector(".error").textContent = "";
    paintComposer();
  };
  composer.addEventListener("focusin", () => composer.classList.add("used"));
  // On a phone the empty box folds back to two lines, a moment later so that the tap lands where it was aimed.
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#composer, .menu, dialog")) return;
    setTimeout(() => {
      const v = composerValues();
      if (!v.title && !v.body.trim() && !composer.contains(document.activeElement))
        composer.classList.remove("used");
    }, 350);
  });
  composer.addEventListener("click", (e) => {
    if (!e.target.closest("button, textarea, .chip")) composer.elements.title.focus();
  });
  composer.elements.title.onkeydown = (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    composer.elements.body.focus();
  };
  composer.onsubmit = (e) => {
    e.preventDefault();
    if (d) publishComposer();
  };
  $("#composer-more").onclick = () => d && composerOptions();
}
