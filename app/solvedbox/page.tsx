import { notFound } from "next/navigation";
import { metadataFor } from "../../lib/seo";
import { mode } from "../../lib/dodo";
export const dynamic = "force-dynamic";
export const metadata = {
  ...metadataFor(
    "/solvedbox",
    "SolvedBox: tools built to solve real problems | onsolved",
    "Search SaaS, apps and tools people have built to solve real problems, vote for the ones that work, and list your own.",
  ),
  ...(mode === "live" ? {} : { robots: { index: false, follow: false } }),
};
// The list is filled in by /solvedbox.js.
export default function SolvedBoxPage() {
  if (mode === "off") notFound();
  return (
    <section className="wrap" id="solvedbox">
      <div className="sb-top">
        <div>
          <h1>SolvedBox</h1>
          <p>Tools people have built to solve real problems.</p>
        </div>
        <button className="btn btn-primary" id="sb-add" type="button" disabled>
          Add listing
        </button>
      </div>
      <div id="sb-body" aria-live="polite">
        <p className="muted">Loading…</p>
      </div>
    </section>
  );
}
