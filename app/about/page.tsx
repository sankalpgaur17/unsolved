import { metadataFor, Schema } from "../../lib/seo";
export const metadata = metadataFor(
  "/about",
  "How Unsolved works | Community questions and privacy",
  "Learn how to share a problem, post anonymously, join discussions and follow members on Unsolved.",
);
const questions = [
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
];
const principles = [
  [
    "Open by default",
    "Every post is public, so the next person with the same problem starts with answers, not a blank page.",
    '<circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />',
  ],
  [
    "You stay in control",
    "Post anonymously, and choose who can see your email and social links in your profile settings.",
    '<rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />',
  ],
  [
    "Ideas over titles",
    "A good idea counts more than a job title. Everyone starts on equal ground.",
    '<circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 6.2a3.2 3.2 0 0 1 0 6M18 14.8c2 .6 3.3 2.4 3.3 5.2" />',
  ],
];
const audience = [
  [
    "Students",
    "Bring a project idea or a campus problem and find people to work with.",
  ],
  ["Innovators", "Test whether a problem is real before you build anything."],
  ["Builders", "Find real problems that are worth your skills and time."],
  [
    "Anyone",
    "You do not need to be technical to post. Just describe what is wrong.",
  ],
];
export default function About() {
  return (
    <div id="view-about" className="ab">
      <div className="wrap">
        <section className="about-hero">
          <span className="ab-eyebrow">About Unsolved</span>
          <h1>Good problems should not stay stuck.</h1>
          <p>
            Unsolved is a public home for real problems. Post the problem you
            face, or find one worth solving, and connect with the people who
            want to solve it.
          </p>
          <div className="ab-actions">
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
        </section>

        <section className="blk">
          <span className="ab-eyebrow">Who it is for</span>
          <h2>Built for people who want to make things better</h2>
          <div className="who-list">
            {audience.map(([name, text]) => (
              <div key={name}>
                <b>{name}</b>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="blk">
          <span className="ab-eyebrow">Principles</span>
          <h2>What we stand for</h2>
          <div className="vals">
            {principles.map(([title, text, shape]) => (
              <div className="val" key={title}>
                <div className="ic">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <g
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      dangerouslySetInnerHTML={{ __html: shape }}
                    />
                  </svg>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="blk">
          <span className="ab-eyebrow">Founder</span>
          <h2>Who is behind it</h2>
          <div className="founder">
            <div className="fo-av" aria-hidden="true">
              SG
            </div>
            <div className="fo-body">
              <div className="fo-name">Sankalp Gaur</div>
              <div className="fo-role">Founder, Unsolved</div>
              <div className="fo-tags">
                <span>Age 22</span>
                <span>Computer science engineering graduate</span>
                <span>Innovator</span>
              </div>
              <p className="fo-lead">
                The best ideas start with a real problem.
              </p>
              <p>
                Sankalp built Unsolved so that anyone can put a problem in front
                of people who care enough to solve it.
              </p>
            </div>
          </div>
        </section>

        <div className="cta ab-contact">
          <div>
            <h2>Facing a problem or have feedback?</h2>
            <p>Write to us. Every message is read.</p>
          </div>
          <a
            className="btn btn-primary"
            href="mailto:sankalpgaur@unsolved.live"
          >
            sankalpgaur@unsolved.live
          </a>
        </div>

        <section className="blk">
          <span className="ab-eyebrow">FAQ</span>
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
      </div>
    </div>
  );
}
