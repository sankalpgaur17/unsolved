// Products shown in the home page scroller. Empty slots show "+".
// To list one: put its SVG logo in public/listings/ and add a line here, for example
// { name: "Example", url: "https://example.com", logo: "/listings/example.svg", line: "What it does, in one line." },
export type Listing = {
  name: string;
  url: string;
  logo: string;
  line: string;
  about?: string;
};
export const listings: Listing[] = [];
export const slots = 10;
