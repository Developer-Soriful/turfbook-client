import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { parseSafeNextPath } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a TurfBook player account with email or Google to start requesting turf bookings.",
};

interface RegisterPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const nextPath = parseSafeNextPath(params.next);

  return (
    <AuthShell
      eyebrow="Join TurfBook"
      title="Create your account"
      description="Register as a player to discover venues and send hourly booking requests."
    >
      <RegisterForm nextPath={nextPath} />
    </AuthShell>
  );
}
