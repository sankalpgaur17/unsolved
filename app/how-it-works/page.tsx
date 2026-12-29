import { metadataFor } from "../../lib/seo";
export const metadata = metadataFor(
  "/how-it-works",
  "How it works | onsolved",
  "Post a problem, find problems to solve, get ideas from the community and build something people need.",
);
export default function HowItWorks() {
  return (
    <section className="blk wrap" id="how">
      <h1>How it works</h1>
      <p className="sub">
        Three steps. You decide who sees your contact details.
      </p>
      <div className="steps">
        <div className="step">
          <div className="n">1</div>
          <h3>Post your problem</h3>
          <p>
            Say what is wrong, who it affects and what you have tried. You can
            post anonymously.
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
          <h3>Follow people</h3>
          <p>
            Follow a named profile to see their public problems. For anonymous
            posts, join the discussion on the problem itself.
          </p>
        </div>
      </div>
    </section>
  );
}
