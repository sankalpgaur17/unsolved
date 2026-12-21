export type AccountView =
  | "profile"
  | "my-problems"
  | "discussions"
  | "badges"
  | "settings"
  | "following"
  | "followers"
  | "member"
  | "admin";
const titles: Record<AccountView, string> = {
  profile: "Profile",
  "my-problems": "My problems",
  discussions: "Discussions",
  badges: "Badges",
  settings: "Settings",
  following: "Following",
  followers: "Followers",
  member: "Member",
  admin: "Admin",
};
// Private pages: never indexed. Their content is filled in by /pages.js after sign-in data loads.
export const accountMetadata = (view: AccountView) => ({
  title: titles[view] + " | Unsolved",
  robots: { index: false, follow: false },
});
export default function AccountPage({
  view,
  handle,
}: {
  view: AccountView;
  handle?: string;
}) {
  return (
    <section
      className="wrap account-page"
      id="account-page"
      data-view={view}
      data-handle={handle}
    >
      <h1 className="sr">{titles[view]}</h1>
      <div id="account-body"></div>
    </section>
  );
}
