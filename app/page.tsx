import { published, type Post } from "../lib/public";
import { Schema, metadataFor, origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export const metadata = metadataFor(
  "/",
  "Unsolved | Discover real problems worth solving",
  "Browse real problems shared by students, builders and communities. Discuss ideas, share a challenge or follow public profiles.",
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
export default async function Home() {
  const posts = await published();
  return (
    <>
      <Schema
        value={{ "@type": "WebSite", name: "Unsolved", url: origin + "/" }}
      />
      <Schema
        value={{
          "@type": "Organization",
          name: "Unsolved",
          url: origin + "/",
          logo: origin + "/apple.png",
          email: "sankalpgaur@unsolved.live",
          description: "A public collection of real problems worth solving.",
          founder: { "@type": "Person", name: "Sankalp Gaur" },
        }}
      />
      <div id="view-home">
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>Post a problem. Find one worth solving.</h1>
              <p className="lead">
                Unsolved is a public repository of real problems. Post the one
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
                    placeholder="Search problems, people"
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
                placeholder="Search problems, profiles or #tags"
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
            <button className="btn" id="filterBtn" aria-haspopup="dialog">
              <svg>
                <use href="#sliders" />
              </svg>
              Filters
              <span className="badge" id="fcount" hidden></span>
            </button>
            <button className="btn" id="randomBtn">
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
          <div className="list" id="list">
            {posts.slice(0, 9).map((p) => (
              <ProblemCard key={p.id} post={p} />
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
