import type { Metadata } from "next";
export const origin = new URL(
  process.env.SITE_URL || "https://unsolved-silk.vercel.app",
).origin;
export const pathFor = (id: string) => "/problems/" + encodeURIComponent(id);
export const preview =
  process.env.VERCEL_ENV === "preview" || process.env.DEMO_MODE === "1";
export function metadataFor(
  path: string,
  title: string,
  description: string,
): Metadata {
  const url = origin + path;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: preview ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "Unsolved",
      images: [{ url: origin + "/share.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [origin + "/share.png"],
    },
  };
}
export function Schema({ value }: { value: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...value,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
