import { AuthGuard } from "@/components/auth/auth-guard";
import { PlayerDashboard } from "@/components/dashboard/player-dashboard";

export default function PlayerPage() {
  return (
    <AuthGuard allowedRoles={["PLAYER"]}>
      <PlayerDashboard />
    </AuthGuard>
  );
}
