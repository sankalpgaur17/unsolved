import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("admin");
export default function Page() {
  return <AccountPage view="admin" />;
}
