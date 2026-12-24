import type { Metadata } from "next";
import { AccountView } from "@/components/account/account-view";
import { AuthGuard } from "@/components/auth/auth-guard";

export const metadata: Metadata = {
  title: "My account",
};

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountView />
    </AuthGuard>
  );
}
