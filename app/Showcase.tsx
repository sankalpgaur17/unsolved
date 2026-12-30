import { listings as byHand, slots, type Listing } from "../lib/listings";
import { freeLeft, homeListings, mode } from "../lib/products";
export default async function Showcase() {
  const [left, paid] = await Promise.all([freeLeft(), homeListings()]);
  const listings: Listing[] = [
    ...byHand,
    ...(paid || []).map(
      (p: { name: string; url: string; logo: string; about: string }) => ({
        name: p.name,
        url: p.url,
        logo: p.logo,
        line: p.name,
        about: p.about,
      }),
    ),
  ];
  const apply = mode === "live" ? "/solvedbox" : "/list-your-product";
  const items = Array.from(
    { length: Math.max(slots, listings.length) },
    (_, i) => listings[i],
  );
  return (
    <section className="showcase" aria-labelledby="showcase-title">
      <div className="showcase-head">
        <h2 id="showcase-title">Just Shipped</h2>
        <p>Solved for your unsolved</p>
        <a href={apply}>{left ? "List your product, first 5 free" : "List your product"}</a>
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
                      title={x.about}
                      tabIndex={copy ? -1 : undefined}
                    >
                      <img src={x.logo} alt={x.name} width="24" height="24" />
                      <span>{x.line}</span>
                    </a>
                  ) : (
                    <a
                      className="slot empty"
                      href={apply}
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
