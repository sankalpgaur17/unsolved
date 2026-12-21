import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("profile");
export default function Page() {
  return <AccountPage view="profile" />;
}
