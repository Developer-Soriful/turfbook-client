import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/ui/logo";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  "Discover published turfs with transparent hourly rates",
  "Request one-hour slots and track owner approval",
  "Role-aware access for players, owners, and admins",
];

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  return (
    <section className="section-shell py-10 sm:py-14 lg:py-20">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-[0_30px_80px_-45px_rgba(15,23,42,0.35)] lg:grid-cols-[0.9fr_1.1fr]">
        <div className="hero-grid relative hidden flex-col justify-between p-9 text-white lg:flex">
          <div>
            <Logo light />
            <h2 className="mt-12 text-3xl leading-tight font-black tracking-tight">
              Your next game starts with one account.
            </h2>
            <p className="mt-4 text-sm leading-6 text-emerald-50/70">
              One secure TurfBook account unlocks role-aware tools across the
              platform.
            </p>
            <ul className="mt-8 space-y-4">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-emerald-50/85">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-emerald-50/45">
            Secure cookie-based sessions · Protected player, owner, and admin roles
          </p>
        </div>

        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          <div className="mt-7">{children}</div>
          <p className="mt-8 text-center text-xs text-slate-500">
            <Link href="/" className="font-semibold text-emerald-800 hover:text-emerald-600">
              Back to TurfBook home
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
