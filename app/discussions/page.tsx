import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("discussions");
export default function Page() {
  return <AccountPage view="discussions" />;
}
