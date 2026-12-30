// The parts around every page as a visitor who is not signed in sees them. public/account.js draws the
// same sidebar once the account is known, so keep the two in step.
import { iconSvg, type IconName } from "./icons";
import { mode } from "./dodo";
const link = (icon: IconName, title: string, href: string) =>
  `<a class="rail-link" href="${href}" title="${title}">${iconSvg(icon)}<span class="lbl">${title}</span></a>`;
export const signedOutRail =
  '<div class="rail-nav">' +
  link("house", "Home", "/") +
  (mode === "live" ? link("package", "SolvedBox", "/solvedbox") : "") +
  link("help", "How it works", "/how-it-works") +
  link("info", "About", "/about") +
  '</div><div class="rail-join"><p>Sign in to follow people, save problems and get replies.</p><button type="button" class="outline" onclick="login()">Sign in</button></div><div class="rail-nav">' +
  `<button type="button" class="rail-link" title="Dark mode" onclick="theme()">${iconSvg("moon")}<span class="lbl">Dark mode</span></button></div>`;
export const signedOutAccount =
  '<button type="button" class="outline" onclick="login()">Sign in</button>';

// Runs before the first paint: the chosen theme, the sidebar as it was left, and the member's own menu
// (kept in this browser and removed on sign-out), so nothing blinks from page to page.
export const restoreFrame = `(function(){try{
var $=function(i){return document.getElementById(i)},b=document.body,l=localStorage,m=function(q){return matchMedia(q).matches},wide=m("(min-width: 761px)"),c=null;
if(l.theme)document.documentElement.dataset.theme=l.theme;
try{c=JSON.parse(l.getItem("onsolved-frame"))}catch(e){}
if(c){$("sidebar").innerHTML=c[0];$("account").innerHTML=c[1];b.setAttribute("data-self","")}
var s=l.getItem("unsolved-rail"),o=wide&&(s?s==="open":m("(min-width: 1000px)")),t=$("rail-toggle");
b.toggleAttribute("data-rail-open",o);t.setAttribute("aria-expanded",String(o));
if(!wide)$("query").placeholder="Search onsolved";
document.querySelectorAll("#sidebar a,#tabbar a").forEach(function(a){a.getAttribute("href")===location.pathname?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")})
}catch(e){}})()`;
