// A browser's own list may open upwards and over the pointer, which picks an option by accident.
// With a mouse or keyboard our list opens below the field instead. Phones keep their own picker.
let menu; // { list, field, at, close }
const ownMenus = () =>
  "popover" in HTMLElement.prototype &&
  matchMedia("(hover: hover) and (pointer: fine)").matches;
function openMenu(field) {
  const options = [...field.options],
    list = document.createElement("ul"),
    scroller = field.closest("dialog") || document.scrollingElement;
  list.className = "menu";
  list.id = "menu";
  list.tabIndex = -1;
  list.popover = "manual";
  list.setAttribute("role", "listbox");
  list.setAttribute(
    "aria-label",
    field.getAttribute("aria-label") ||
      field.closest("label")?.firstChild?.textContent ||
      "Options",
  );
  list.innerHTML = options
    .map(
      (o, i) =>
        `<li role="option" id="menu-${i}" data-i="${i}" aria-selected="${o.selected}"${o.value ? "" : ' class="none"'}>${esc(o.text)}</li>`,
    )
    .join("");
  // Only when the field is almost at the bottom edge, move just enough to fit a few choices.
  // Places on the screen are measured in screen pixels, but the site may be drawn a little smaller.
  const z = field.getBoundingClientRect().width / field.offsetWidth || 1;
  const lack = field.getBoundingClientRect().bottom + 170 * z - innerHeight;
  if (lack > 0) scroller.scrollBy({ top: lack / z, behavior: "instant" });
  (field.closest("dialog") || document.body).append(list);
  const place = () => {
    const r = field.getBoundingClientRect(),
      width = Math.min(Math.max(r.width, 230 * z), innerWidth - 16);
    list.style.width = width / z + "px";
    list.style.left =
      Math.max(8, Math.min(r.left, innerWidth - width - 8)) / z + "px";
    list.style.top = r.bottom / z + 6 + "px";
    list.style.maxHeight =
      Math.max(90, Math.min(320, (innerHeight - r.bottom) / z - 18)) + "px";
  };
  const point = (i, keep) => {
    menu.at = Math.max(0, Math.min(options.length - 1, i));
    list.querySelector(".at")?.classList.remove("at");
    const el = list.children[menu.at];
    el.classList.add("at");
    list.setAttribute("aria-activedescendant", el.id);
    if (keep) return;
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop - 6;
    const end = el.offsetTop + el.offsetHeight + 6 - list.clientHeight;
    if (end > list.scrollTop) list.scrollTop = end;
  };
  const outside = (e) => {
    if (!list.contains(e.target) && e.target !== field) close(false);
  };
  const close = (back = true) => {
    document.removeEventListener("pointerdown", outside, true);
    removeEventListener("scroll", place, true);
    removeEventListener("resize", place);
    list.remove();
    menu = null;
    if (back) field.focus({ preventScroll: true });
  };
  const choose = (i) => {
    const changed = field.selectedIndex !== i;
    close();
    if (!changed) return;
    field.selectedIndex = i;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };
  let typed = "",
    pause;
  list.onkeydown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 }[e.key];
    if (e.key === "Tab") return close();
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (step) point(menu.at + step);
    else if (e.key === "Home") point(0);
    else if (e.key === "End") point(options.length - 1);
    else if (e.key === "Escape") close();
    else if (e.key === "Enter" || (e.key === " " && !typed)) choose(menu.at);
    else if (e.key.length === 1) {
      typed += e.key.toLowerCase();
      clearTimeout(pause);
      pause = setTimeout(() => (typed = ""), 700);
      const i = options.findIndex((o) =>
        o.text.toLowerCase().startsWith(typed),
      );
      if (i >= 0) point(i);
    }
  };
  list.onpointermove = (e) => {
    const el = e.target.closest("li");
    if (el && +el.dataset.i !== menu.at) point(+el.dataset.i, true);
  };
  list.onclick = (e) => {
    e.stopPropagation();
    const el = e.target.closest("li");
    if (el) choose(+el.dataset.i);
  };
  menu = { list, field, at: 0, close };
  place();
  list.showPopover();
  list.focus({ preventScroll: true });
  point(Math.max(0, field.selectedIndex));
  addEventListener("scroll", place, true);
  addEventListener("resize", place);
  document.addEventListener("pointerdown", outside, true);
}
document.addEventListener("mousedown", (e) => {
  const field = e.target.closest?.("select");
  if (!field || field.disabled || e.button || !ownMenus()) return;
  e.preventDefault();
  if (menu?.field === field) return menu.close();
  menu?.close(false);
  openMenu(field);
});
document.addEventListener("keydown", (e) => {
  if (
    !e.target.matches?.("select") ||
    e.target.disabled ||
    !["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) ||
    !ownMenus()
  )
    return;
  e.preventDefault();
  openMenu(e.target);
});
