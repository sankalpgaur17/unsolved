import { notFound } from "next/navigation";
import { published } from "../../../lib/public";
import { Schema, metadataFor, pathFor, origin } from "../../../lib/seo";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
async function find(params: Props["params"]) {
  const { id } = await params;
  const post = (await published()).find((p) => p.id === id);
  if (!post) notFound();
  return post;
}
export async function generateMetadata({ params }: Props) {
  const p = await find(params);
  return metadataFor(
    pathFor(p.id),
    p.title + " · " + p.category + " problem statement | Unsolved",
    p.body.replace(/\s+/g, " ").trim().slice(0, 160),
  );
}
export default async function Problem({ params }: Props) {
  const p = await find(params);
  const related = (await published())
    .filter((other) => other.category === p.category && other.id !== p.id)
    .slice(0, 3);
  const date = Number.isFinite(p.time)
    ? new Date(p.time).toISOString()
    : undefined;
  const url = origin + pathFor(p.id);
  return (
    <div className="public-reader wrap" id="public-reader" data-id={p.id}>
      <Schema
        value={{
          "@type": "DiscussionForumPosting",
          headline: p.title,
          text: p.body,
          url,
          mainEntityOfPage: url,
          datePublished: date,
          // Starter problems were written by the site itself.
          author: p.starter
            ? { "@type": "Organization", name: "Unsolved", url: origin }
            : { "@type": "Person", name: p.person?.name || "Anonymous" },
          articleSection: p.category,
          keywords: p.tags,
          commentCount: p.comments.length,
          comment: p.comments.map((c) => ({
            "@type": "Comment",
            text: c.text,
            author: { "@type": "Person", name: c.person?.name || "Anonymous" },
          })),
        }}
      />
      <Schema
        value={{
          "@type": "BreadcrumbList",
          itemListElement: [
            ["Problems", origin + "/"],
            [p.title, url],
          ].map(([name, item], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item,
          })),
        }}
      />
      <article>
        <p>
          {p.category} {p.status && " · " + p.status}
        </p>
        <h1>{p.title}</h1>
        <p>
          {!p.starter && (p.person?.name || "Anonymous") + " · "}
          {date && <time dateTime={date}>{date.slice(0, 10)}</time>}
        </p>
        <p>{p.body}</p>
      </article>
      <section>
        <h2>Discussion</h2>
        {p.comments.map((c, i) => (
          <article key={i}>
            <strong>{c.person?.name || "Anonymous"}</strong>
            <p>{c.text}</p>
          </article>
        ))}
      </section>
      {related.length > 0 && (
        <section>
          <h2>Related problems</h2>
          {related.map((x) => (
            <p key={x.id}>
              <a href={pathFor(x.id)}>{x.title}</a>
            </p>
          ))}
        </section>
      )}
      <a href="/#problems">Browse all problems</a>
    </div>
  );
}
