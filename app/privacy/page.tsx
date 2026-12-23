import { metadataFor } from "../../lib/seo";
export const metadata = metadataFor(
  "/privacy",
  "Privacy Policy | Unsolved",
  "What Unsolved collects, who can see it, and how to ask for it to be deleted.",
);
export default function Privacy() {
  return (
    <div className="ab">
      <div className="wrap">
        <article className="ab-prose">
          <section className="about-hero">
            <h1>Privacy Policy</h1>
            <p className="ab-lead">
              What we collect, who can see it and what you can do about it.
            </p>
            <p>Last updated: 23 December 2026</p>
          </section>
          <section>
            <h2>Who runs Unsolved</h2>
            <p>
              Unsolved (unsolved.live) is run by Sankalp Gaur in India. Contact:{" "}
              <a href="mailto:sankalpgaur@unsolved.live">
                sankalpgaur@unsolved.live
              </a>
              .
            </p>
          </section>
          <section>
            <h2>What we collect</h2>
            <ul>
              <li>Your email address, to sign you in with a one-time code.</li>
              <li>
                Your profile: display name, username and, if you add them,
                profession, photo, LinkedIn and X links.
              </li>
              <li>
                What you do: problems, drafts, comments, reactions, saved
                problems, follows, reports, feedback and badges.
              </li>
              <li>
                Basic technical data, such as your IP address, which our hosting
                and sign-in providers log to run and protect the service.
              </li>
            </ul>
          </section>
          <section>
            <h2>Who can see it</h2>
            <p>
              Published problems and comments, and your named profile, are
              public. Search engines and AI assistants can read them.
            </p>
            <p>
              Your email address is not shown to other members. You choose
              whether your LinkedIn and X links are public, visible to signed-in
              members or hidden.
            </p>
            <p>
              Anonymous posts hide your name from other members, but they are
              still linked to your account in our database. The site owner can
              access that data to run the service, handle abuse or meet a legal
              duty.
            </p>
          </section>
          <section>
            <h2>How we use it</h2>
            <p>
              To run your account, show your contributions, send sign-in codes,
              handle reports, improve the site and see how much it is used. We
              do not sell your data or show ads.
            </p>
          </section>
          <section>
            <h2>Services we use</h2>
            <p>
              We share only what is needed with the providers that run Unsolved:
            </p>
            <ul>
              <li>Supabase: database and sign-in (servers in South Korea).</li>
              <li>Vercel: website hosting.</li>
              <li>Resend: sign-in emails.</li>
              <li>ImprovMX: forwarding email you send to us.</li>
            </ul>
            <p>
              Because of this, your data may be processed outside India. We may
              also disclose data if the law requires it.
            </p>
          </section>
          <section>
            <h2>Cookies and browser storage</h2>
            <p>
              We use a sign-in cookie that lasts about an hour, and your
              browser's storage to remember your session, theme, layout and
              unsaved drafts. We do not use advertising cookies.
            </p>
          </section>
          <section>
            <h2>Your choices</h2>
            <p>
              You can edit your profile, change who sees your links and delete
              your own problems on the site.
            </p>
            <p>
              To get a copy of your data, correct it or delete your account,
              email{" "}
              <a href="mailto:sankalpgaur@unsolved.live">
                sankalpgaur@unsolved.live
              </a>{" "}
              from the address you signed up with. We aim to act within 30 days.
              Copies may remain for a while in backups and search engine caches.
            </p>
          </section>
          <section>
            <h2>Children</h2>
            <p>
              If you are under 18, use Unsolved only with a parent or guardian's
              permission.
            </p>
          </section>
          <section>
            <h2>Changes</h2>
            <p>
              If this policy changes, we will update this page and its date.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
