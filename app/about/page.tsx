import { metadataFor, Schema } from "../../lib/seo";
export const metadata = metadataFor(
  "/about",
  "How Unsolved works | Community questions and privacy",
  "Learn how to share a problem, post anonymously, join discussions and follow members on Unsolved.",
);
const questions = [
  [
    "What is Unsolved?",
    "Unsolved is a public collection of real problems. Anyone can browse it. Members can post problems, discuss ideas and follow members.",
  ],
  [
    "Who can see my post?",
    "Anyone can read posts. You need an account to comment, offer help or follow someone.",
  ],
  [
    "Can I post without my name?",
    "Yes. Your anonymous posts and replies on those posts have no profile link. People can join the discussion without seeing who you are.",
  ],
  [
    "How do I follow someone?",
    "Open a named profile and choose Follow. Their public posts appear under Following. Following never reveals private contact details or anonymous posts.",
  ],
  [
    "How is the community kept safe?",
    "Members can report posts and comments, and moderators review each report.",
  ],
  [
    "How do I give feedback?",
    "Signed-in members can send private feedback from the footer of any page. You can also email sankalpgaur@unsolved.live.",
  ],
];
export default function About() {
  return (
    <div id="view-about">
      <div className="wrap">
        <section className="about-hero">
          <h1>Good problems should not stay stuck.</h1>
          <p>
            Unsolved is a place to post real problems and to find ones worth
            solving. Share the problem you face, or pick one to build on, and
            connect with the people who want to solve it.
          </p>
        </section>

        <section className="blk">
          <h2>What is Unsolved?</h2>
          <p className="about-p">
            Unsolved is a public home for real problems. Students bring project
            ideas, innovators test whether a problem is worth solving, and
            builders find something meaningful to work on. Every problem is open
            to read, discuss and build on.
          </p>
        </section>

        <section className="blk">
          <h2>What we believe</h2>
          <div className="vals">
            <div className="val">
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <g
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                  </g>
                </svg>
              </div>
              <h3>Problems belong in the open</h3>
              <p>
                Every post is public, so the next person with the same problem
                starts with answers, not a blank page.
              </p>
            </div>
            <div className="val">
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <g
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </g>
                </svg>
              </div>
              <h3>You control your contact details</h3>
              <p>
                You can post anonymously. Choose who can see your email and
                social links in your profile settings.
              </p>
            </div>
            <div className="val">
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <g
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="9" cy="8" r="3.2" />
                    <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 6.2a3.2 3.2 0 0 1 0 6M18 14.8c2 .6 3.3 2.4 3.3 5.2" />
                  </g>
                </svg>
              </div>
              <h3>Everyone can help</h3>
              <p>
                Students, makers and experts all start on equal ground. A good
                idea counts more than a title.
              </p>
            </div>
          </div>
        </section>

        <section className="blk">
          <h2>Who it is for</h2>
          <div className="who-list">
            <div>
              <b>Students</b>
              <span>
                Bring a project idea or a campus problem and find people to work
                with.
              </span>
            </div>
            <div>
              <b>Innovators</b>
              <span>
                Test whether a problem is real before you build anything.
              </span>
            </div>
            <div>
              <b>Builders</b>
              <span>
                Find real problems that are worth your skills and time.
              </span>
            </div>
            <div>
              <b>Anyone with a problem</b>
              <span>
                You do not need to be technical to post. Just describe what is
                wrong.
              </span>
            </div>
          </div>
        </section>

        <section className="blk">
          <h2>Questions people ask</h2>
          <div className="faq">
            <Schema
              value={{
                "@type": "FAQPage",
                mainEntity: questions.map(([name, text]) => ({
                  "@type": "Question",
                  name,
                  acceptedAnswer: { "@type": "Answer", text },
                })),
              }}
            />
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="blk">
          <h2>About the founder</h2>
          <p className="about-p">
            <b>Sankalp Gaur</b>, 22, is a computer science engineering graduate,
            an AI engineer and an innovator who believes the best ideas start
            with a real problem. He built Unsolved so that anyone can put a
            problem in front of people who care enough to solve it.
          </p>
        </section>

        <section className="blk">
          <h2>Facing a problem or have feedback?</h2>
          <p className="about-p">
            If something is not working or you have an idea to make Unsolved
            better, write to{" "}
            <a href="mailto:sankalpgaur@unsolved.live">
              sankalpgaur@unsolved.live
            </a>
            . Every message is read.
          </p>
        </section>

        <div className="cta">
          <h2>Have a problem that needs fresh eyes?</h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn-primary" data-post="">
              <svg>
                <use href="#plus" />
              </svg>
              Post a problem
            </button>
            <a className="btn" href="/#problems">
              Browse problems
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
