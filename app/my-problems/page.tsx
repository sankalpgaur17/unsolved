import AccountPage, { accountMetadata } from "../AccountPage";
export const metadata = accountMetadata("my-problems");
export default function Page() {
  return <AccountPage view="my-problems" />;
}
