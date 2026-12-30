// Lucide icons drawn on the server, so the frame of the page never waits for a script.
import {
  Bell,
  Bookmark,
  CircleHelp,
  Ellipsis,
  EyeOff,
  Hash,
  House,
  Info,
  Menu,
  Moon,
  PackageOpen,
  Plus,
  Search,
  SlidersHorizontal,
  UserRound,
} from "lucide";
type Node = [string, Record<string, string | number>, Node[]?];
const nodes = {
  bell: Bell,
  bookmark: Bookmark,
  help: CircleHelp,
  ellipsis: Ellipsis,
  "eye-off": EyeOff,
  hash: Hash,
  house: House,
  info: Info,
  menu: Menu,
  moon: Moon,
  package: PackageOpen,
  plus: Plus,
  search: Search,
  sliders: SlidersHorizontal,
  user: UserRound,
};
export type IconName = keyof typeof nodes;
const draw = ([tag, attrs, children = []]: Node): string =>
  `<${tag} ${Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ")}>${children.map(draw).join("")}</${tag}>`;
export function iconSvg(name: IconName) {
  const [tag, attrs, children] = nodes[name] as unknown as Node;
  return draw([tag, { ...attrs, class: "lucide", "aria-hidden": "true" }, children]);
}
