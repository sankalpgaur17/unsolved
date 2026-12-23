import { metadataFor } from "../../lib/seo";
export const metadata = metadataFor(
  "/terms",
  "Terms and Conditions | Unsolved",
  "The rules for using Unsolved and posting problems and comments.",
);
export default function Terms() {
  return (
    <div className="ab">
      <div className="wrap">
        <article className="ab-prose">
          <section className="about-hero">
            <h1>Terms and Conditions</h1>
            <p className="ab-lead">
              The rules for using Unsolved. By using it, you agree to them.
            </p>
            <p>Last updated: 23 December 2026</p>
          </section>
          <section>
            <h2>Using Unsolved</h2>
            <p>
              Unsolved is a free place to post, find and discuss real problems.
              If you are under 18, you need a parent or guardian's permission.
              Keep your sign-in codes private. You are responsible for what
              happens under your account.
            </p>
          </section>
          <section>
            <h2>What you post</h2>
            <p>
              You keep ownership of what you write. You give us a free,
              worldwide, non-exclusive licence to store, display and share it as
              part of running and promoting Unsolved.
            </p>
            <p>
              Posts are public. Anyone may read a problem and build a solution
              to it. Do not post secrets, confidential information or an idea
              you want to protect. Unsolved does not own, verify or protect
              ideas or solutions.
            </p>
          </section>
          <section>
            <h2>What is not allowed</h2>
            <ul>
              <li>
                Anything illegal, hateful, harassing, sexually explicit or
                threatening.
              </li>
              <li>
                Other people's private information, or pretending to be someone
                else.
              </li>
              <li>Content you have no right to share.</li>
              <li>Spam, scams, advertising or malware.</li>
              <li>
                Attacking the site, or getting around its limits or security.
              </li>
            </ul>
          </section>
          <section>
            <h2>Moderation</h2>
            <p>
              You can report a post or comment. We may remove content or suspend
              an account that breaks these terms or the law.
            </p>
          </section>
          <section>
            <h2>Dealing with other members</h2>
            <p>
              Members are independent. Any collaboration, payment or agreement
              is between you and them. Check who you are dealing with before you
              share contact details or money.
            </p>
          </section>
          <section>
            <h2>No guarantees</h2>
            <p>
              Unsolved is provided as it is. Posts come from members and starter
              prompts, and may be wrong or out of date. Nothing here is
              professional, medical, legal or financial advice. The site may
              change or be unavailable.
            </p>
            <p>
              As far as the law allows, we are not liable for losses that come
              from using Unsolved or relying on what is posted on it.
            </p>
          </section>
          <section>
            <h2>Ending your account</h2>
            <p>
              You can stop using Unsolved at any time, and ask us to delete your
              account.
            </p>
          </section>
          <section>
            <h2>Law and contact</h2>
            <p>
              These terms follow the laws of India. If they change, we will
              update this page and its date. Questions or complaints:{" "}
              <a href="mailto:sankalpgaur@unsolved.live">
                sankalpgaur@unsolved.live
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
