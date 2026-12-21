import AccountPage, { accountMetadata } from "../../AccountPage";
export const metadata = accountMetadata("member");
export default async function Page({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  return <AccountPage view="member" handle={decodeURIComponent(handle)} />;
}
