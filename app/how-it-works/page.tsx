import { metadataFor } from "../../lib/seo";
export const metadata = metadataFor(
  "/how-it-works",
  "How it works | Unsolved",
  "Learn how to post a problem, get ideas from the community and connect privately with people who can help.",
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
          <h3>Connect privately</h3>
          <p>
            Send an introduction request. Choose which contact details to share
            with accepted connections.
          </p>
        </div>
      </div>
    </section>
  );
}
