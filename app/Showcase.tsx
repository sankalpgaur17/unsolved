import { listings, slots } from "../lib/listings";
export default function Showcase() {
  const items = Array.from(
    { length: Math.max(slots, listings.length) },
    (_, i) => listings[i],
  );
  return (
    <section className="showcase wrap" aria-labelledby="showcase-title">
      <h2 id="showcase-title">Just Shipped</h2>
      <p className="showcase-sub">Solved for your onsolved</p>
      <div className="marquee">
        <div className="marquee-track">
          {/* The second copy makes the loop seamless; assistive tech reads only the first. */}
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy || undefined}>
              {items.map((x, i) => (
                <li key={i}>
                  {x ? (
                    <a
                      className="slot"
                      href={x.url}
                      target="_blank"
                      rel="sponsored noopener"
                      tabIndex={copy ? -1 : undefined}
                    >
                      <img src={x.logo} alt={x.name} width="48" height="48" />
                      <span>{x.line}</span>
                    </a>
                  ) : (
                    <a
                      className="slot empty"
                      href="/list-your-product"
                      aria-label="List your product here"
                      tabIndex={copy ? -1 : undefined}
                    >
                      +
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <p className="showcase-call">
        Built something that solves a problem?{" "}
        <strong>The first 5 listings are free.</strong>{" "}
        <a href="/list-your-product">Apply to be listed</a>
      </p>
    </section>
  );
}
