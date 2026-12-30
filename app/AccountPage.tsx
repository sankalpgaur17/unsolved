export type AccountView =
  | "profile"
  | "my-problems"
  | "discussions"
  | "saved"
  | "badges"
  | "settings"
  | "member"
  | "admin";
const titles: Record<AccountView, string> = {
  profile: "Profile",
  "my-problems": "My problems",
  discussions: "Discussions",
  saved: "Saved",
  badges: "Badges",
  settings: "Settings",
  member: "Member",
  admin: "Admin",
};
// Private pages: never indexed. Their content is filled in by /pages.js after sign-in data loads.
export const accountMetadata = (view: AccountView) => ({
  title: titles[view] + " | onsolved",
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
      data-clarity-mask="true"
      data-view={view}
      data-handle={handle}
    >
      <h1 className="sr">{titles[view]}</h1>
      <div id="account-body"></div>
    </section>
  );
}
