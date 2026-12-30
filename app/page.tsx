import { published, type Post } from "../lib/public";
import Composer from "./Composer";
import Showcase from "./Showcase";
import Icon from "./Icon";
import { Schema, metadataFor, origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export const metadata = metadataFor(
  "/",
  "onsolved | Real problem statements for projects and startups",
  "Find real problem statements for mini, final year and hackathon projects and startup ideas. Post a problem, build something and list your SaaS.",
);
// The first topics offered; public/app.js knows the full list.
const topics = [
  "Technology",
  "Healthcare",
  "Education",
  "Environment",
  "Transportation",
  "Finance",
  "Everyday Life",
];
function FeedPost({ post: p }: { post: Post }) {
  return (
    <article className="fp">
      <span className="fp-pic" aria-hidden="true"></span>
      <div className="fp-main">
        <div className="fp-who">
          <b className="noname">
            {p.person?.name || (p.starter ? "onsolved team" : "Anonymous")}
          </b>
        </div>
        <h2>
          <a href={pathFor(p.id)}>{p.title}</a>
        </h2>
        <p className="fp-text short">{p.body.slice(0, 400)}</p>
        <div className="fp-tags">
          <span className="tag">#{p.category.replace(/[^\p{L}\p{N}]/gu, "")}</span>
        </div>
        <div className="fp-gap"></div>
      </div>
    </article>
  );
}
export default async function Home() {
  const posts = await published();
  const faced = [...posts].sort((a, b) => b.faced - a.faced).slice(0, 4);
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
        <div className="feed">
          <Showcase />
          <div id="problems"></div>
          <div className="feed-tabs">
            <div id="tabs" role="group" aria-label="Sort problems">
              <button className="tab active">Trending</button>
              <button className="tab">Latest</button>
              <button className="tab">Most faced</button>
              <button className="tab self-only">Following</button>
            </div>
            <button type="button" id="filterBtn" aria-haspopup="dialog">
              <Icon name="sliders" />
              <span className="lbl">Filter</span>
              <span className="badge" id="fcount" hidden></span>
            </button>
          </div>
          <h1 className="lead">Post a problem. Find one worth solving.</h1>
          <Composer />
          <div id="active" aria-label="Active filters"></div>
          <div id="profile-results" aria-live="polite"></div>
          <p className="count" id="count" aria-live="polite" hidden></p>
          <div id="list">
            {posts.slice(0, 9).map((p) => (
              <FeedPost key={p.id} post={p} />
            ))}
          </div>
          <div className="more">
            <button className="outline" id="more" hidden>
              Show more problems
            </button>
          </div>
        </div>
        {/* Wide screens only */}
        <aside className="discover" aria-label="Discover">
          <section className="box">
            <h2>Trending problems</h2>
            <ul id="trending">
              {faced.map((p) => (
                <li key={p.id}>
                  <a href={pathFor(p.id)}>
                    {p.title}
                    <small>
                      {p.faced
                        ? `${p.faced} ${p.faced === 1 ? "person faces" : "people face"} this`
                        : p.category}
                    </small>
                  </a>
                </li>
              ))}
            </ul>
            <button type="button" className="box-more" id="trending-more">
              Show more
            </button>
          </section>
          <section className="box">
            <h2>Recommended topics</h2>
            <div id="topics" role="group" aria-label="Topics">
              {topics.map((t) => (
                <button type="button" key={t}>
                  {t}
                </button>
              ))}
            </div>
            <button type="button" className="box-more" id="topics-more">
              All topics
            </button>
          </section>
        </aside>
      </div>
    </>
  );
}
