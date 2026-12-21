import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("following");
export default function Page() {
  return <AccountPage view="following" />;
}
