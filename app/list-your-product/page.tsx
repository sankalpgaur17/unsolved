import { metadataFor } from "../../lib/seo";
import { mode } from "../../lib/dodo";
import { home, listing } from "../../lib/plans";
export const metadata = metadataFor(
  "/list-your-product",
  "List your SaaS or product | onsolved",
  "List and market your SaaS, app or tool on the onsolved home page, next to the real problems people post. The first 5 listings are free.",
);
const mail =
  "mailto:sankalpgaur@onsolved.com?subject=" +
  encodeURIComponent("Product listing request") +
  "&body=" +
  encodeURIComponent(
    "Product name:\nWebsite link:\nOne line about the problem it solves:\n\n(Please attach your logo as an SVG file.)",
  );
export default function ListYourProduct() {
  return (
    <div className="ab">
      <div className="wrap">
        <article className="ab-prose">
          <section className="about-hero">
            <h1>List your product</h1>
            <p className="ab-lead">
              Built a SaaS, app or tool that solves a real problem? Put it on
              the onsolved home page. The first 5 listings are free.
            </p>
            <div className="ab-actions">
              {mode === "live" ? (
                <a className="btn btn-primary" href="/solvedbox">
                  Open SolvedBox
                </a>
              ) : (
                <a className="btn btn-primary" href={mail}>
                  Email your application
                </a>
              )}
            </div>
          </section>
          {mode !== "off" && (
            <section>
              <h2>Price</h2>
              <p>
                After the first 5, a listing on the SolvedBox page costs $
                {listing.now} a year. Showing it on both SolvedBox and the
                home page costs ${home.now} a year in total. These are early bird
                prices, and will later be ${listing.later} and ${home.later}.
                It renews every year at the price you joined at, and you can
                cancel auto-renewal at any time. If we do not
                approve a listing, we refund it in full.
              </p>
            </section>
          )}
          {mode !== "live" && (
            <section>
              <h2>What to send</h2>
              <p>
                Email{" "}
                <a href="mailto:sankalpgaur@onsolved.com">
                  sankalpgaur@onsolved.com
                </a>{" "}
                with:
              </p>
              <ul>
                <li>Your product name.</li>
                <li>Your logo as an SVG file, ideally square.</li>
                <li>Your website link, starting with https://.</li>
                <li>
                  One line about the problem it solves, under 80 characters.
                </li>
              </ul>
            </section>
          )}
          <section>
            <h2>Guidelines</h2>
            <ul>
              <li>The product is live and you built it or may promote it.</li>
              <li>You have the right to use the logo.</li>
              <li>
                Nothing illegal, adult, misleading or harmful, and no malware.
              </li>
              <li>
                Listings are reviewed by hand. We may decline or remove any
                listing.
              </li>
              <li>
                A listing is not an endorsement or a guarantee of the product.
              </li>
            </ul>
          </section>
        </article>
      </div>
    </div>
  );
}
