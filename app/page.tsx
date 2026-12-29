import { published, type Post } from "../lib/public";
import Composer from "./Composer";
import Showcase from "./Showcase";
import { Schema, metadataFor, origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export const metadata = metadataFor(
  "/",
  "onsolved | Real problem statements for projects and startups",
  "Find real problem statements for mini, final year and hackathon projects and startup ideas. Post a problem, build something and list your SaaS.",
);
function ProblemCard({ post: p }: { post: Post }) {
  return (
    <article className="pc">
      <div>
        <div className="meta">{p.category}</div>
        <h2>
          <a href={pathFor(p.id)}>{p.title}</a>
        </h2>
        <p className="ex">{p.body.slice(0, 240)}</p>
      </div>
    </article>
  );
}
function FeedPost({ post: p }: { post: Post }) {
  return (
    <article className="fp">
      <span className="fp-pic" aria-hidden="true"></span>
      <div className="fp-main">
        <div className="fp-who">{p.category}</div>
        <h2>
          <a href={pathFor(p.id)}>{p.title}</a>
        </h2>
        <p className="fp-text short">{p.body.slice(0, 400)}</p>
      </div>
    </article>
  );
}
export default async function Home() {
  const posts = await published();
  return (
    <>
      <Schema
        value={{ "@type": "WebSite", name: "onsolved", url: origin + "/" }}
      />
      <Schema
        value={{
          "@type": "Organization",
          name: "onsolved",
         
          url: origin + "/",
          logo: origin + "/apple.png",
          email: "sankalpgaur@onsolved.com",
          description:
            "A public collection of real problem statements for student projects, hackathons and startups, where makers can list the products they build.",
          knowsAbout: [
            "problem statements for final year projects",
            "mini project problem statements",
            "hackathon problem statements",
            "startup ideas from real problems",
            "SaaS ideas from real problems",
            "finding problems worth solving",
            "listing and marketing a SaaS product",
          ],
          founder: { "@type": "Person", name: "Sankalp Gaur" },
        }}
      />
      <div id="view-home">
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>Post a problem. Find one worth solving.</h1>
              <p className="lead">
                onsolved is a public repository of real problems. Post the one
                you face, or find one worth building on, then connect with the
                people who want to solve it.
              </p>
              <div className="find">
                <label className="search">
                  <svg aria-hidden="true">
                    <use href="#search" />
                  </svg>
                  <input
                    id="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Search problems"
                    aria-label="Search problems and profiles"
                  />
                </label>
                <button className="btn btn-primary" id="go">
                  Search
                </button>
              </div>
              <div className="quick">
                <span>Explore</span>
                <button data-topic="Healthcare">Healthcare</button>
                <button data-topic="Education">Education</button>
                <button data-topic="Environment">Environment</button>
                <button data-topic="Technology">Technology</button>
              </div>
              <div className="facts"></div>
            </div>
            <div className="stack" id="stack" aria-label="Featured problems">
              {posts[0] && <ProblemCard post={posts[0]} />}
            </div>
          </div>
        </section>

        <Showcase />

        <section className="blk wrap" id="problems">
          <h2>Browse problems</h2>
          <div className="toolbar">
            <label className="search grow">
              <svg aria-hidden="true">
                <use href="#search" />
              </svg>
              <input
                id="query"
                type="search"
                autoComplete="off"
                placeholder="Search problems or people"
                aria-label="Search problems and profiles"
              />
              <button
                className="x"
                id="clearSearch"
                aria-label="Clear search"
                hidden
              >
                ×
              </button>
            </label>
            <button
              className="btn"
              id="filterBtn"
              aria-haspopup="dialog"
              title="Filters"
            >
              <svg>
                <use href="#sliders" />
              </svg>
              Filters
              <span className="badge" id="fcount" hidden></span>
            </button>
            <button className="btn" id="randomBtn" title="Surprise me">
              <svg>
                <use href="#shuffle" />
              </svg>
              Surprise me
            </button>
          </div>
          <div
            className="tabs"
            id="tabs"
            role="group"
            aria-label="Sort problems"
          ></div>
          <div
            className="states"
            id="states"
            role="group"
            aria-label="Open or solved"
          ></div>
          <div
            className="chips"
            id="chips"
            role="group"
            aria-label="Topics"
          ></div>
          <div className="chips" id="active" aria-label="Active filters"></div>
          <div id="profile-results" aria-live="polite"></div>
          <p className="count" id="count" aria-live="polite"></p>
          <Composer />
          <div className="list" id="list">
            {posts.slice(0, 9).map((p) => (
              <FeedPost key={p.id} post={p} />
            ))}
          </div>
          <div className="more">
            <button className="btn" id="more" hidden>
              Show more problems
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
