import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("followers");
export default function Page() {
  return <AccountPage view="followers" />;
}
