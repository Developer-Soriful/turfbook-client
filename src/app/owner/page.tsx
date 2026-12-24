import { AuthGuard } from "@/components/auth/auth-guard";
import { OwnerDashboard } from "@/components/dashboard/owner-dashboard";

export default function OwnerPage() {
  return (
    <AuthGuard allowedRoles={["OWNER"]}>
      <OwnerDashboard />
    </AuthGuard>
  );
}
