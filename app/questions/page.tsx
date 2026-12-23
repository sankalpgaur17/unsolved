import { metadataFor, Schema } from "../../lib/seo";
export const metadata = metadataFor(
  "/questions",
  "Problem statements and startup ideas: common questions | Unsolved",
  "How to find real problem statements for a final year project, hackathon or startup, check a problem is real, and post your own.",
);
const groups: [string, [string, string][]][] = [
  [
    "For students",
    [
      [
        "Where can I find real problem statements for a final year project?",
        "Look for problems that real people have described, not lists of project titles. On Unsolved you can browse problems by topic and open the discussion to learn who is affected and what has been tried.",
      ],
      [
        "How do I choose a good final year project problem?",
        "Pick one where you can reach the people who have it. Check that you can build and test something small in the time you have, and confirm your department accepts the topic.",
      ],
      [
        "What makes a good problem statement?",
        "It says who has the problem, what goes wrong, when it happens and why current options fall short. It describes the problem and leaves the solution open.",
      ],
      [
        "How do I write a problem statement?",
        "Write one or two sentences in this shape: who is affected, what they are trying to do, what stops them and what it costs them. Then ask someone with the problem whether you got it right.",
      ],
      [
        "Where can I find hackathon problem ideas?",
        "Start with the problems your hackathon sets, since those are what is judged. If the theme is open, choose a narrow problem you can demonstrate in a day or two.",
      ],
      [
        "Can I find mini project ideas here?",
        "Yes. Choose a topic, look for an open problem and solve one small part of it rather than the whole thing.",
      ],
    ],
  ],
  [
    "For innovators and builders",
    [
      [
        "How do I find a startup idea?",
        "Start from a problem people already have instead of brainstorming a product. Notice what frustrates you and the people around you, especially in work or places you know well.",
      ],
      [
        "Where can I find problems worth solving?",
        "Talk to people about what slows them down, read complaints in communities and reviews, and browse problems posted on Unsolved.",
      ],
      [
        "How do I know if a problem is real?",
        "Find several people who have it and ask what they did the last time it happened. If they already spend time or money on a workaround, that is a strong sign.",
      ],
      [
        "How do I validate a problem before building?",
        "Speak to the people affected before writing any code. Ask about what they have done, not whether they like your idea.",
      ],
      [
        "Should I solve a problem that already has solutions?",
        "It can be worth it if people still struggle. Find out why the existing options fail them: price, language, access or effort.",
      ],
      [
        "Can I build on a problem someone else posted?",
        "Yes, and it helps to tell them. Join the discussion, ask questions and credit the people who shaped your understanding.",
      ],
    ],
  ],
  [
    "If you have a problem",
    [
      [
        "Where can I post a problem to get ideas for solving it?",
        "You can post it on Unsolved. Describe what happens, who it affects and what you have tried, and others can reply in public.",
      ],
      [
        "Do I need to be technical to post a problem?",
        "No. Describe it in your own words, the way you would tell a friend.",
      ],
      [
        "What should I include when I post a problem?",
        "A clear title, what goes wrong, who it affects, how often and what you have already tried. Add the place if the problem is local.",
      ],
      [
        "What if my problem has already been posted?",
        "Open it and choose I face this too, then add anything different about your case in the discussion. One busy discussion is more useful than several quiet ones.",
      ],
      [
        "Should I post something confidential?",
        "No. Problems and discussions are public, so leave out private, sensitive or business-secret details.",
      ],
    ],
  ],
  [
    "Using Unsolved",
    [
      [
        "What is Unsolved?",
        "Unsolved is a public collection of real problems. People post the problems they face, and students, innovators and builders find ones to work on.",
      ],
      [
        "Is Unsolved free to use?",
        "Yes, there is no charge to browse, post or join discussions.",
      ],
      [
        "Do I need an account?",
        "Not to read. You need one to post, comment, offer help or follow people.",
      ],
      [
        "What does I face this too mean?",
        "It tells others you have the same problem. The count shows how widely a problem is shared.",
      ],
      [
        "How do I see only open or solved problems?",
        "Use the All, Open and Solved switch above the problem list on the home page.",
      ],
    ],
  ],
];
export default function Questions() {
  return (
    <div className="ab">
      <div className="wrap">
        <article className="ab-prose">
          <section className="about-hero">
            <h1>Questions about finding and solving real problems</h1>
            <p className="ab-lead">
              Short answers for students, innovators and anyone with a problem
              to share.
            </p>
            <div className="ab-actions">
              <a className="btn btn-primary" href="/#problems">
                Browse problems
              </a>
              <button className="btn" data-post="">
                Post a problem
              </button>
            </div>
          </section>
          <Schema
            value={{
              "@type": "FAQPage",
              mainEntity: groups.flatMap(([, list]) =>
                list.map(([name, text]) => ({
                  "@type": "Question",
                  name,
                  acceptedAnswer: { "@type": "Answer", text },
                })),
              ),
            }}
          />
          {groups.map(([title, list]) => (
            <section key={title}>
              <h2>{title}</h2>
              {list.map(([question, answer]) => (
                <div className="qa" key={question}>
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </div>
              ))}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
