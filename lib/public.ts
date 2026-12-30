import { cache } from "react";
import { community } from "../community";

export type Post = {
  id: string;
  starter?: boolean;
  title: string;
  body: string;
  category: string;
  status: string;
  tags: string[];
  time: number;
  faced: number;
  person: { name: string } | null;
  comments: { text: string; person: { name: string } | null }[];
};
type Row = Post & {
  tool?: boolean;
  draft: boolean;
  anon: boolean;
  score: number;
  counts: { face: number; urgent: number; interest: number };
};
const nameOnly = (p: Post["person"]) => (p ? { name: p.name } : null);
const rank = (p: Row) =>
  p.score +
  p.counts.face +
  p.comments.length * 2 +
  p.counts.urgent +
  p.counts.interest;

// Request-scoped, anonymous read. Never pass cookies, session tokens or full profiles into HTML.
export const published = cache(async (): Promise<Post[]> => {
  const feed =
    process.env.DEMO_MODE === "1" && !process.env.VERCEL
      ? await fetch("http://127.0.0.1:3001/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
          cache: "no-store",
        }).then((r) => r.json())
      : await community({}, null, null);
  return (feed.posts as Row[])
    .filter((p) => !p.draft)
    .sort((a, b) => Number(b.tool) - Number(a.tool) || rank(b) - rank(a))
    .map((p) => ({
      id: p.id,
      starter: p.starter,
      title: p.title,
      body: p.body,
      category: p.category,
      status: p.status,
      tags: p.tags,
      time: p.time,
      faced: p.score + p.counts.face,
      person: p.anon ? null : nameOnly(p.person),
      comments: p.comments.map((c) => ({
        text: c.text,
        person: nameOnly(c.person),
      })),
    }));
});
