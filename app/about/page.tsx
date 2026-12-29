import { metadataFor, Schema } from "../../lib/seo";
export const metadata = metadataFor(
  "/about",
  "About onsolved | Find problems, build something, list your product",
  "Who onsolved is for and how to find problems, post one anonymously, join discussions and list the SaaS or product you built.",
);
const questions = [
  [
    "Where can students find problem statements for projects?",
    "On onsolved. Browse real problems by topic for a mini, final year or hackathon project, and read the discussion to see who is affected.",
  ],
  [
    "Where can innovators find problems worth solving?",
    "Browse the problems people have posted and check how many say they face them too. Talk to those people before you build.",
  ],
  [
    "Where can I post a problem to find a solution?",
    "Post it on onsolved. Describe what goes wrong and what you have tried, and others can reply with ideas or offer to help.",
  ],
  [
    "How do I list my SaaS or product on onsolved?",
    "Open List your product and email us its name, logo, website link and one line about the problem it solves. We review every application by hand. Approved products appear in Just Shipped on the home page, and the first 5 listings are free.",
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
];
export default function About() {
  return (
    <div id="view-about" className="ab">
      <div className="wrap">
        <article className="ab-prose">
          <section className="about-hero">
            <span className="ab-eyebrow">About onsolved</span>
            <h1>Good problems should not stay stuck.</h1>
            <p className="ab-lead">
              onsolved is a public home for real problems. Post the problem you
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

          <section>
            <h2>Who it is for</h2>
            <p>
              onsolved is for students looking for a project worth building,
              innovators testing whether a problem is real, builders who want
              work that matters, and anyone with a problem they cannot solve
              alone. You do not need to be technical to post. Just describe what
              is wrong.
            </p>
          </section>

          <section>
            <h2>What we stand for</h2>
            <p>
              Every post is public, so the next person with the same problem
              starts with answers, not a blank page. You stay in control: post
              anonymously, and choose who can see your email and social links.
              And a good idea counts more than a job title.
            </p>
          </section>

          <section>
            <h2>The founder</h2>
            <p className="ab-quote">
              The best ideas start with a real problem.
            </p>
            <p>
              Sankalp Gaur, 22, is a computer science engineering graduate and
              an innovator. He built onsolved so that anyone can put a problem
              in front of people who care enough to solve it.
            </p>
          </section>

          <section>
            <h2>Facing a problem or have feedback?</h2>
            <p>
              Write to{" "}
              <a href="mailto:sankalpgaur@onsolved.com">
                sankalpgaur@onsolved.com
              </a>
              . Every message is read.
            </p>
          </section>

          <section>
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
        </article>
      </div>
    </div>
  );
}
