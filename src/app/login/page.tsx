import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { parseSafeNextPath } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Log in",
  description:
    "Sign in to your TurfBook account with email and password or Google.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = parseSafeNextPath(params.next);

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to TurfBook"
      description="Manage your bookings, venue requests, or platform access from one account."
    >
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
