import Enhance from "./Enhance";
import { clarityId, clarityScript } from "../lib/clarity";
import Icon from "./Icon";
import { mode } from "../lib/dodo";
import { restoreFrame, signedOutAccount, signedOutRail } from "../lib/frame";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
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
        <header>
          <div className="top-left">
            <button
              id="rail-toggle"
              className="ib"
              type="button"
              aria-controls="sidebar"
              aria-expanded="false"
              aria-label="Menu"
              suppressHydrationWarning
            >
              <Icon name="menu" />
            </button>
            <a className="brand" href="/" aria-label="onsolved home">
              <img
                className="mark"
                src="/logo.svg"
                alt=""
                width="29"
                height="29"
              />
              <span>onsolved</span>
            </a>
          </div>
          {/* The one search: it filters the home page as you type, and from any other page it opens there. */}
          <form className="find" id="find" action="/" role="search">
            <Icon name="search" />
            <input
              id="query"
              name="q"
              type="search"
              autoComplete="off"
              enterKeyHint="search"
              placeholder="Search problems, people or topics"
              aria-label="Search problems, people or topics"
              suppressHydrationWarning
            />
            <button
              type="button"
              className="x"
              id="clearSearch"
              aria-label="Clear search"
              hidden
            >
              ×
            </button>
          </form>
          <div className="top-right">
            <button className="btn btn-primary" data-post="" disabled>
              <Icon name="plus" />
              Post a problem
            </button>
            <div
              id="account"
              data-clarity-mask="true"
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: signedOutAccount }}
            />
          </div>
        </header>

        <aside
          id="sidebar"
          data-clarity-mask="true"
          aria-label="Menu"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: signedOutRail }}
        />
        {/* Phones only */}
        <nav id="tabbar" aria-label="Main">
          <a href="/" suppressHydrationWarning>
            <Icon name="house" />
            Home
          </a>
          {mode === "live" ? (
            <a href="/solvedbox" suppressHydrationWarning>
              <Icon name="package" />
              Solvedbox
            </a>
          ) : (
            <a href="/saved" suppressHydrationWarning>
              <Icon name="bookmark" />
              Saved
            </a>
          )}
          <button
            className="plus"
            data-post=""
            aria-label="Post a problem"
            disabled
          >
            <Icon name="plus" />
          </button>
          <button id="alerts" type="button">
            <Icon name="bell" />
            Alerts
          </button>
          <a href="/profile" suppressHydrationWarning>
            <Icon name="user" />
            You
          </a>
        </nav>
        <script dangerouslySetInnerHTML={{ __html: restoreFrame }} />
        <main id="top">{children}</main>
        <footer>
          <a className="brand" href="/">
            <img
              className="mark"
              src="/logo.svg"
              alt=""
              width="29"
              height="29"
            />
            onsolved
          </a>
          <nav aria-label="Footer">
            <a href="/about">About</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <button type="button" id="feedback" disabled>
              Feedback
            </button>
          </nav>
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
