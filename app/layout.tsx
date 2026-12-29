import Enhance from "./Enhance";
import { clarityId, clarityScript } from "../lib/clarity";
// Draws the remembered sidebar before the first paint, so it does not blink on every page.
const restoreRail = `try{var c=JSON.parse(sessionStorage.getItem("unsolved-rail-html")),t=document.getElementById("rail-toggle"),r=document.getElementById("sidebar");if(c){t.innerHTML=c[0];r.innerHTML=c[1];t.hidden=r.hidden=false;var s=localStorage.getItem("unsolved-rail"),o=matchMedia("(min-width: 900px)").matches&&(s?s==="open":matchMedia("(min-width: 1240px)").matches);document.body.toggleAttribute("data-rail-open",o);t.setAttribute("aria-expanded",String(o));t.setAttribute("aria-label",o?"Hide sidebar":"Show sidebar");document.body.style.setProperty("--head",document.querySelector("body>header").getBoundingClientRect().height+"px");r.querySelectorAll("a").forEach(function(a){a.getAttribute("href")===location.pathname?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")})}}catch(e){}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href={"/style.css?v=" + process.env.ASSET_V} />
        {/* Chrome and Edge prepare a page as you point at its link, so the click feels instant. */}
        <script
          type="speculationrules"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              prerender: [
                {
                  where: {
                    and: [
                      { href_matches: "/*" },
                      { not: { href_matches: "/api*" } },
                    ],
                  },
                  eagerness: "moderate",
                },
              ],
            }),
          }}
        />
        <link rel="icon" href="/logo.svg" />
        <link rel="apple-touch-icon" href="/apple.png" />
      </head>
      <body suppressHydrationWarning>
        <svg
          width="0"
          height="0"
          style={{ position: "absolute" }}
          aria-hidden="true"
        >
          <defs>
            <symbol id="mark" viewBox="0 0 40 40">
              <path
                d="M20 5a15 15 0 1 0 14.2 10"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="31.5" cy="8.5" r="4.2" fill="var(--amber)" />
            </symbol>
            <symbol id="search" viewBox="0 0 24 24">
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </g>
            </symbol>
            <symbol id="plus" viewBox="0 0 24 24">
              <path
                d="M12 5v14M5 12h14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </symbol>
            <symbol id="moon" viewBox="0 0 24 24">
              <path
                d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </symbol>
            <symbol id="mark-b" viewBox="0 0 24 24">
              <path
                d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </symbol>
            <symbol id="sliders" viewBox="0 0 24 24">
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                <circle cx="16" cy="7" r="2" />
                <circle cx="8" cy="17" r="2" />
              </g>
            </symbol>
            <symbol id="shuffle" viewBox="0 0 24 24">
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.6 0 2.8-.8 3.7-2M14 9c.9-1.2 2-2 3.700-2H20M17 4l3 3-3 3M17 14l3 3-3 3" />
              </g>
            </symbol>
          </defs>
        </svg>

        <header>
          <div className="wrap nav">
            <button
              id="rail-toggle"
              className="rail-toggle"
              type="button"
              aria-controls="sidebar"
              hidden
              data-clarity-mask="true"
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: "" }}
            />
            <a className="brand" href="/#top" aria-label="unsolved home">
              <svg aria-hidden="true">
                <use href="#mark" />
              </svg>
              unsolved
            </a>
            <nav className="links" aria-label="Main">
              <a href="/#problems">Problems</a>
              <a href="/how-it-works">How it works</a>
              <a href="/about" id="nav-about">
                About
              </a>
            </nav>
            <div className="sp"></div>
            <div className="acts">
              <button
                className="btn icon"
                id="theme"
                aria-label="Switch light or dark theme"
              >
                <svg>
                  <use href="#moon" />
                </svg>
              </button>
              <div id="account"></div>
              <button className="btn btn-primary" data-post="" disabled>
                <svg>
                  <use href="#plus" />
                </svg>
                Post a problem
              </button>
            </div>
          </div>
        </header>

        <aside
          hidden
          id="sidebar"
          data-clarity-mask="true"
          aria-label="Your account"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: "" }}
        />
        <script dangerouslySetInnerHTML={{ __html: restoreRail }} />
        <main id="top">{children}</main>
        <footer>
          <div className="wrap">
            <a className="brand" href="/#top" style={{ fontSize: 18 }}>
              <svg aria-hidden="true" style={{ width: 24, height: 24 }}>
                <use href="#mark" />
              </svg>
              unsolved
            </a>
            <span>A community repository of open problems.</span>
            <span className="footer-actions">
              <a href="/about">About</a>
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
              <button className="btn" id="feedback" disabled>
                Feedback
              </button>
            </span>
          </div>
        </footer>
        <dialog aria-labelledby="dialog-title" data-clarity-mask="true">
          <div id="panel"></div>
        </dialog>
        <output hidden></output>
        <Enhance />
        {clarityId && (
          <script dangerouslySetInnerHTML={{ __html: clarityScript }} />
        )}
      </body>
    </html>
  );
}
