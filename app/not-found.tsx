import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found | unsolved",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="wrap gate">
      <h1>Page not found</h1>
      <p>This link does not lead anywhere. The problem may have been removed.</p>
      <a className="btn btn-primary" href="/">
        Browse problems
      </a>
    </section>
  );
}
