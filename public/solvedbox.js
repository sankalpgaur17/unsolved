// SolvedBox: search, votes, adding a listing and paying for it. The admin also approves listings here.
let sb, sbFor;
const sbRoot = $("#solvedbox"),
  sbArrow = (up) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${up ? "M12 4l7 8h-4v8H9v-8H5z" : "M12 20l7-8h-4V4H9v8H5z"}"/></svg>`,
  sbHost = (p) => new URL(p.url).hostname.replace(/^www\./, ""),
  sbTools = (n) => n + (n === 1 ? " tool" : " tools");
// Every word counts a little: a match in the name or tags ranks above one in the description.
function sbFound(q) {
  const words = q
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !smallWords.has(w))
    .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  if (!words.length) return sb.items;
  return sb.items
    .map((p) => {
      const name = (p.name + " " + p.tags.join(" ")).toLowerCase(),
        about = p.about.toLowerCase();
      return [
        p,
        words.reduce(
          (n, w) => n + (name.includes(w) ? 2 : about.includes(w) ? 1 : 0),
          0,
        ),
      ];
    })
    .filter(([, n]) => n)
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p);
}
function sbCard(p, foot) {
  return `<article class="sb" data-id="${p.id}"><div class="sb-head"><img src="${esc(p.logo)}" alt="" width="48" height="48"><div><h2>${esc(p.name)}</h2><small>${esc(sbHost(p))}</small></div></div><p>${esc(p.about)}</p><div class="sb-tags">${p.tags.map((t) => `<button type="button" onclick="${esc(`sbSearch(${JSON.stringify(t)})`)}">#${esc(t)}</button>`).join("")}</div><div class="sb-foot">${foot}</div></article>`;
}
const sbVisit = (p) =>
  `<a href="${esc(p.url)}" target="_blank" rel="sponsored noopener">Visit website</a>`;
function sbVotes(p) {
  const b = (v, name) =>
    `<button type="button" aria-label="${name} ${esc(p.name)}" aria-pressed="${p.vote === v}" ${p.mine ? 'disabled title="You can’t vote for your own product"' : ""} onclick="sbVote('${p.id}',${v})">${sbArrow(v > 0)}</button>`;
  return `<div class="vote">${b(1, "Upvote")}<b>${p.score}</b>${b(-1, "Downvote")}</div>`;
}
const sbDay = (t) =>
  new Date(t).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
// A yearly payment that is some days late, or a year that ended while auto-renewal was on, has failed.
const sbFailed = (p) =>
  p.status === "live" &&
  p.renews &&
  (p.until < Date.now() || (p.next && p.next < Date.now() - 4 * 86400000));
function sbState(p) {
  if (p.status === "live")
    return sbFailed(p)
      ? "Renewal payment failed"
      : p.until < Date.now()
        ? "Ended on " + sbDay(p.until)
        : p.renews && p.next
          ? "Live. Renews on " + sbDay(p.next)
          : "Live until " + sbDay(p.until);
  return {
    unpaid: "Not paid yet",
    review:
      "We are reviewing it" +
      (p.renews === undefined
        ? ""
        : p.renews
          ? ". Auto-renewal is on."
          : ". Auto-renewal is off."),
    declined: p.free
      ? "Not approved"
      : "Not approved. Your payment will be refunded.",
    refunded: "Refunded",
  }[p.status];
}
// What the owner can do with their own listing.
function sbOwn(p) {
  if (p.status === "unpaid")
    return btn("", "Continue to payment", `sbPay('${p.id}')`, "primary");
  if (p.renews === undefined || !["review", "live"].includes(p.status))
    return "";
  if (sbFailed(p))
    return (
      btn("", "Update payment", `sbPay('${p.id}','cardProduct')`, "primary") +
      btn("", "Cancel auto-renewal", `sbRenew('${p.id}',false)`, "outline")
    );
  if (p.status === "live" && p.until < Date.now()) return "";
  return p.renews
    ? btn("", "Cancel auto-renewal", `sbRenew('${p.id}',false)`, "outline")
    : btn("", "Turn on auto-renewal", `sbRenew('${p.id}',true)`, "outline");
}
function drawSolvedbox() {
  if (!sbRoot || !d) return;
  // Votes and your own listings belong to the account, so signing in or out loads them again.
  if (sbFor !== d.me) return sbLoad();
  if (!sb) return;
  const body = $("#sb-body");
  $("#sb-add").disabled = sb.mode === "off";
  if (sb.mode === "off") {
    body.innerHTML = '<p class="empty">SolvedBox opens soon.</p>';
    return;
  }
  const q = $("#query").value.trim(),
    list = sbFound(q),
    recent = sb.mine.filter(
      (p) =>
        !(sb.admin && p.status === "review") &&
        (p.status !== "unpaid" || Date.now() - p.time < 7 * 86400000),
    );
  $("#clearSearch").hidden = !q;
  body.innerHTML =
    (sb.mode === "test"
      ? '<p class="sb-note">Test mode. Only you can see this page, and only test cards work.</p>'
      : "") +
    (!q && sb.review.length
      ? `<h2 class="sb-title">To review</h2><div class="sb-grid">${sb.review
          .map((p) =>
            sbCard(
              p,
              sbVisit(p) +
                `<span class="sb-by">${esc(p.maker)}, ${p.free ? "free" : p.home ? "paid, with home page" : "paid"}</span>` +
                btn("", "Approve", `sbReview('${p.id}',true)`, "primary") +
                btn("", "Decline", `sbDecline('${p.id}')`, "outline"),
            ),
          )
          .join("")}</div>`
      : "") +
    (!q && recent.length
      ? `<h2 class="sb-title">Your listings</h2><div class="sb-grid">${recent
          .map((p) =>
            sbCard(p, `<span class="sb-by">${sbState(p)}</span>` + sbOwn(p)),
          )
          .join("")}</div>`
      : "") +
    (sb.items.length
      ? `<div class="sb-meta"><span>${sbTools(list.length)}</span><span>${q ? "Best match first" : "Most liked first"}</span></div>`
      : "") +
    (list.length
      ? `<div class="sb-grid">${list
          .map((p) =>
            sbCard(
              p,
              sbVisit(p) +
                (sb.admin
                  ? btn("", "Take down", `sbDecline('${p.id}')`, "outline")
                  : "") +
                sbVotes(p),
            ),
          )
          .join("")}</div>`
      : `<p class="empty">${sb.items.length ? "No tools for this yet. Post it as a problem, so someone can build one." : "No tools yet. Yours can be the first."}</p>`);
  icons();
}
async function sbLoad() {
  const me = d.me;
  sbFor = me;
  try {
    const got = await request({ op: "products" });
    if (sbFor !== me) return;
    sb = got;
    drawSolvedbox();
  } catch (e) {
    // Only the admin is sent the reason for a setup problem.
    const why = /setup|SUPABASE/.test(e.message) ? e.message : "";
    $("#sb-body").innerHTML =
      '<p class="empty">SolvedBox could not be loaded. ' +
      (why && esc(why) + " ") +
      btn("", "Try again", "sbLoad()", "outline") +
      "</p>";
  }
}
function sbSearch(t) {
  $("#query").value = t;
  drawSolvedbox();
  scrollTo({ top: 0, behavior: "instant" });
}
function sbVote(id, v) {
  gate(async () => {
    const p = sb.items.find((x) => x.id === id);
    if (!p || p.mine) return;
    const before = p.vote,
      show = (vote) => {
        p.score += vote - p.vote;
        p.vote = vote;
        // Redrawn in place: a card must not jump away from the pointer. The new order shows next time.
        const spot = document.querySelector(`.sb[data-id="${id}"] .vote`);
        const held = spot?.contains(document.activeElement);
        if (spot) spot.outerHTML = sbVotes(p);
        if (held)
          document
            .querySelector(
              `.sb[data-id="${id}"] .vote button${v > 0 ? "" : ":last-child"}`,
            )
            ?.focus();
      };
    show(before === v ? 0 : v);
    await request({ op: "voteProduct", id, vote: p.vote }).catch(() =>
      show(before),
    );
  });
}
async function sbPay(id, op = "payProduct") {
  const { pay } = await api({ op, id });
  if (pay) location.assign(pay);
}
function sbRenew(id, on) {
  const p = sb.mine.find((x) => x.id === id),
    name = `<strong>${esc(p.name)}</strong>`;
  modal(
    on ? "Turn on auto-renewal?" : "Cancel auto-renewal?",
    on
      ? `<p>${name} will renew every year at the price you joined at${p.next ? `. The next payment is on ${sbDay(p.next)}` : ""}.</p>`
      : `<p>You will not be charged again. ${name} ${p.status === "live" ? (p.until > Date.now() ? `stays listed until ${sbDay(p.until)}` : "is no longer listed") : "keeps the year you have paid for"}.</p>`,
    on ? "Turn on auto-renewal" : "Cancel auto-renewal",
    async () => {
      await request({ op: "renewProduct", id, on });
      closeBox();
      toast(on ? "Auto-renewal is on" : "Auto-renewal is cancelled");
      await sbLoad();
    },
  );
}
async function sbReview(id, approve) {
  await api({ op: "reviewProduct", id, approve });
  toast(approve ? "Listing approved" : "Listing taken down");
  await sbLoad();
}
function sbDecline(id) {
  const p = [...sb.review, ...sb.items].find((x) => x.id === id);
  modal(
    "Take down this listing?",
    `<p><strong>${esc(p.name)}</strong> will not be shown in SolvedBox or on the home page.</p>` +
      (p.free
        ? ""
        : "<p>The payment is not returned by itself. Refund it in your Dodo Payments dashboard, under Payments. The subscription is cancelled for you.</p>"),
    "Take down",
    async () => {
      await sbReview(id, false);
      closeBox();
    },
  );
}
// Each price counts down from the full price while the old one is crossed out.
function sbDiscount(box) {
  box.classList.replace("wait", "play");
  const prices = [...box.querySelectorAll("[data-from]")],
    began = performance.now();
  (function step(now) {
    const t = Math.min(1, Math.max(0, (now - began - 250) / 800)),
      eased = 1 - (1 - t) ** 3;
    for (const el of prices) {
      const { from, to } = el.dataset;
      el.textContent = "$" + Math.round(from - (from - to) * eased);
    }
    if (t < 1 && box.isConnected) requestAnimationFrame(step);
  })(began);
}
function sbForm() {
  const { listing, home } = sb.prices,
    gift =
      sb.free > 0 &&
      ![...sb.items, ...sb.mine].some(
        (p) => p.mine && p.free && ["review", "live"].includes(p.status),
      ),
    off = (x) => Math.round((1 - x.now / x.later) * 100),
    plan = (value, name, about, x, on = "") =>
      `<label><input type="radio" name="place" value="${value}" ${on}><span class="plan-top"><strong>${name}</strong><b class="off">${off(x)}% off</b></span><small>${about}</small><span class="cost"><b data-from="${x.later}" data-to="${x.now}">$${x.now}</b><s>$${x.later}</s></span><small>per year</small><span class="pick" aria-hidden="true"><i>Choose</i><i>${icon("check")}Selected</i></span></label>`;
  let logo = "";
  modal(
    "Add listing",
    '<div class="sb-logo"><span id="sb-logo">+</span><div><strong>App logo</strong><small>Square PNG, JPG or WebP</small></div><label class="btn">Choose logo<input id="sb-file" type="file" accept="image/png,image/jpeg,image/webp"></label></div><div class="sb-two">' +
      field("name", "App name", "", 'required maxlength="60"') +
      field(
        "maker",
        "Developer name",
        d.self.name,
        'required maxlength="80" autocomplete="name"',
      ) +
      "</div>" +
      field(
        "url",
        "Website",
        "",
        'required maxlength="300" inputmode="url" autocomplete="url" placeholder="https://"',
      ) +
      '<label>Brief description<textarea name="about" required maxlength="160" rows="2" placeholder="What problem does it solve, and for whom?"></textarea><small>Up to 160 characters</small></label>' +
      field(
        "tags",
        "Tags (optional)",
        "",
        'maxlength="160" placeholder="excel, reports, finance"',
      ) +
      (gift
        ? `<div class="plan"><p class="plan-head"><strong>Your listing is free</strong><span>One of the first 5</span></p><div class="plan-gift"><span class="plan-top"><strong>SolvedBox and home page</strong><b class="off">100% off</b></span><span class="cost"><b data-from="${home.later}" data-to="0">$0</b><s>$${home.later}</s></span><small>for one year</small></div></div>`
        : `<fieldset class="plan"><legend class="plan-head"><strong>Early bird price</strong><span>Up to ${Math.max(off(listing), off(home))}% off</span></legend><div class="plan-boxes">${plan("", "SolvedBox", "Listed on the SolvedBox page", listing, "checked")}${plan("home", "SolvedBox + home page", "Also in Just Shipped, on the home page", home)}</div></fieldset>`) +
      `<small class="sb-fine">We check every listing before it goes live${gift ? "." : ", and refund you if it is not approved. It renews every year at this price, and you can cancel auto-renewal anytime."} See the <a href="/terms#listings" target="_blank">terms</a>.</small>`,
    gift ? "Send for review" : "Pay $" + listing.now,
    async (a) => {
      if (!logo) throw Error("Choose a logo.");
      const r = await request({
        ...a,
        op: "listProduct",
        logo,
        home: a.place === "home",
      });
      if (r.pay) return location.assign(r.pay);
      closeBox();
      toast("Sent for review");
      await sbLoad();
    },
  );
  dlg.classList.add("listing");
  const box = $("#panel .plan"),
    payButton = $("#panel button.primary"),
    payFor = (x) => {
      payButton.innerHTML = icon("lock") + "Pay $" + x.now;
      icons();
    };
  if (!gift) {
    payFor(listing);
    payButton.insertAdjacentHTML(
      "afterend",
      "<small>Secure payment by Dodo Payments</small>",
    );
  }
  box.onchange = (e) => payFor(e.target.value === "home" ? home : listing);
  // The discount plays once, when the prices come into view. Until then they show the full price.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    box.classList.add("wait");
    for (const el of box.querySelectorAll("[data-from]"))
      el.textContent = "$" + el.dataset.from;
    new IntersectionObserver(
      ([seen], watch) => {
        if (!seen.isIntersecting) return;
        watch.disconnect();
        sbDiscount(box);
      },
      { threshold: 0.9 },
    ).observe(box.querySelector(".cost"));
  }
  $("#sb-file").onchange = async (e) => {
    const error = $("#panel .error");
    try {
      logo = await smallPortrait(e.target.files[0]);
      $("#sb-logo").innerHTML = `<img src="${logo}" alt="Your logo">`;
      error.textContent = "";
    } catch (x) {
      error.textContent = x.message;
    }
  };
}
if (sbRoot) {
  $("#query").placeholder = matchMedia("(min-width: 761px)").matches
    ? "Type your problem, or a tool like Excel"
    : "Search tools";
  $("#query").setAttribute("aria-label", "Search tools");
  $("#query").oninput = () => drawSolvedbox();
  $("#find").onsubmit = (e) => {
    e.preventDefault();
    $("#query").blur();
  };
  $("#clearSearch").onclick = () => {
    $("#query").value = "";
    drawSolvedbox();
    $("#query").focus();
  };
  $("#sb-add").onclick = () =>
    gate(async () => {
      if (sbFor !== d.me || !sb) await sbLoad();
      if (sb?.mode && sb.mode !== "off") sbForm();
    });
  // Back from the payment page.
  const back = new URLSearchParams(location.search).get("listing");
  (async () => {
    if (!back) return drawSolvedbox();
    history.replaceState(null, "", "/solvedbox");
    const said = await request({ op: "checkProduct", id: back }).catch(
      () => null,
    );
    sbFor = undefined;
    if (d) drawSolvedbox();
    if (said?.status === "unpaid")
      toast("Not paid yet. You can continue from Your listings.");
    else if (said) toast("Payment received. We will review your listing.");
  })();
}
