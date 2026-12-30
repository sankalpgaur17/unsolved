import { listings, slots } from "../lib/listings";
export default function Showcase() {
  const items = Array.from(
    { length: Math.max(slots, listings.length) },
    (_, i) => listings[i],
  );
  return (
    <section className="showcase" aria-labelledby="showcase-title">
      <div className="showcase-head">
        <h2 id="showcase-title">Just Shipped</h2>
        <p>Solved for your unsolved</p>
        <a href="/list-your-product">List your product, first 5 free</a>
      </div>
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
                      <img src={x.logo} alt={x.name} width="24" height="24" />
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
    </section>
  );
}
