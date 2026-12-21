import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("settings");
export default function Page() {
  return <AccountPage view="settings" />;
}
