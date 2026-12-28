import { metadataFor } from "../../lib/seo";
export const metadata = metadataFor(
  "/list-your-product",
  "List your product | Unsolved",
  "Show the product you built on the Unsolved home page. The first 5 listings are free.",
);
const mail =
  "mailto:sankalpgaur@unsolved.live?subject=" +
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
              Built something that solves a real problem? Put it on the Unsolved
              home page. The first 5 listings are free.
            </p>
            <div className="ab-actions">
              <a className="btn btn-primary" href={mail}>
                Email your application
              </a>
            </div>
          </section>
          <section>
            <h2>What to send</h2>
            <p>
              Email{" "}
              <a href="mailto:sankalpgaur@unsolved.live">
                sankalpgaur@unsolved.live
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
