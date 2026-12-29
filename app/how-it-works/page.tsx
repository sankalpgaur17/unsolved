import { metadataFor } from "../../lib/seo";
export const metadata = metadataFor(
  "/how-it-works",
  "How it works | onsolved",
  "How onsolved takes a problem from posted to solved: post it, discuss it, build a fix and show who solved it. Plus how to get the most out of it.",
);
const steps = [
  [
    "Post",
    "Describe the problem in your own words: what goes wrong, who it affects and what you have tried. Use your name or stay anonymous.",
  ],
  [
    "Discuss",
    "People with the same problem press “I face this”, so everyone can see how common it is. Others ask questions, share what they know and suggest ideas.",
  ],
  [
    "Build",
    "Anyone can press “I want to solve this” and start working on it. The people in the discussion are the first ones to ask and to test with.",
  ],
  [
    "Solved",
    "Whoever fixes it presses “I solved this”. The person who posted it gets a notification, the solver’s name shows on the problem, and the discussion stays public for the next person.",
  ],
];
const tips = [
  [
    "If you have a problem",
    "Post one problem at a time, and be specific. “I miss my bus because the timings are wrong” gets better answers than “transport is bad”. Search first: if it is already there, press “I face this” and add your side.",
  ],
  [
    "If you want something to build",
    "Look for problems many people face, then read the discussion before you start. Ask what they have tried, build a small version and share it there.",
  ],
  [
    "If you have already built the fix",
    "Tell the people who asked for it by replying to their problem.",
  ],
];
export default function HowItWorks() {
  return (
    <div className="ab" id="how">
      <div className="wrap">
        <article className="ab-prose">
          <section className="about-hero">
            <h1>How it works</h1>
            <p className="ab-lead">
              Problems are scattered across group chats, forums and
              conversations, where the people who could fix them never look.
              onsolved brings them into one place, so every problem has a real
              chance of being solved.
            </p>
          </section>

          <section>
            <h2>From posted to solved</h2>
            <ol className="how-steps">
              {steps.map(([name, text]) => (
                <li key={name}>
                  <h3>{name}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2>How to get the most out of it</h2>
            {tips.map(([who, text], i) => (
              <div className="how-tip" key={who}>
                <h3>{who}</h3>
                <p>
                  {text}
                  {i === 2 && (
                    <>
                      {" "}
                      Then <a href="/list-your-product">
                        apply to list it
                      </a>{" "}
                      in Just Shipped on the home page.
                    </>
                  )}
                </p>
              </div>
            ))}
          </section>

          <section>
            <h2>You stay in control</h2>
            <p>
              Reading is open to everyone, and you only need an account to take
              part. You choose who sees your email and social links, and
              anonymous posts never link to your profile.
            </p>
            <div className="ab-actions">
              <button className="btn btn-primary" data-post="">
                <svg>
                  <use href="#plus" />
                </svg>
                Post a problem
              </button>
              <a className="btn" href="/#problems">
                Find a problem
              </a>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
