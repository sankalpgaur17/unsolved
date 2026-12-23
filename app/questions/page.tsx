import { metadataFor, Schema } from "../../lib/seo";
import { groups } from "../../lib/questions";
export const metadata = metadataFor(
  "/questions",
  "Problem statements and startup ideas: common questions | Unsolved",
  "How to find real problem statements for a final year project, hackathon or startup, check a problem is real, and post your own.",
);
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
