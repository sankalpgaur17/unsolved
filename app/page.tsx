import { published, type Post } from "../lib/public";
import { Schema, metadataFor, origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export const metadata = metadataFor(
  "/",
  "Unsolved | Discover real problems worth solving",
  "Browse real problems shared by students, builders and communities. Discuss ideas, share a challenge or offer help privately.",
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
      <div id="view-home">
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>Share a problem. Find people who can help.</h1>
              <p className="lead">
                Unsolved is a public place for students, innovators and builders
                to post real problems and talk with people who might solve them.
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
                    aria-label="Search problems"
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

        <section className="blk wrap" id="how">
          <h2>How it works</h2>
          <p className="sub">
            Three steps. You decide who sees your contact details.
          </p>
          <div className="steps">
            <div className="step">
              <div className="n">1</div>
              <h3>Post your problem</h3>
              <p>
                Say what is wrong, who it affects and what you have tried. You
                can post anonymously.
              </p>
            </div>
            <div className="step">
              <div className="n">2</div>
              <h3>Get ideas</h3>
              <p>
                Other members comment and offer help. Discussions are public so
                others can learn from them.
              </p>
            </div>
            <div className="step">
              <div className="n">3</div>
              <h3>Connect privately</h3>
              <p>
                Send an introduction request. Choose which contact details to
                share with accepted connections.
              </p>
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
                placeholder="Search problems, categories or #tags"
                aria-label="Search problems"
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
            className="chips"
            id="chips"
            role="group"
            aria-label="Topics"
          ></div>
          <div className="chips" id="active" aria-label="Active filters"></div>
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
