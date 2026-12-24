import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-emerald-950/10 bg-[#081711] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8 lg:py-16">
        <div className="max-w-sm">
          <Logo light />
          <p className="mt-4 text-sm leading-6 text-slate-400">
            Find a pitch, request your slot, and get back to the game. TurfBook
            makes turf booking simple for players and venue owners.
          </p>
        </div>

        <div>
          <h2 className="text-xs font-bold tracking-[0.18em] text-lime-300 uppercase">
            Discover
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <Link href="/turfs" className="transition hover:text-white">
                Explore turfs
              </Link>
            </li>
            <li>
              <Link href="/turfs?sortBy=hourlyRate&sortOrder=asc" className="transition hover:text-white">
                Budget-friendly venues
              </Link>
            </li>
            <li>
              <Link href="/turfs?sortBy=name&sortOrder=asc" className="transition hover:text-white">
                Browse A–Z
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold tracking-[0.18em] text-lime-300 uppercase">
            Account
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <Link href="/login" className="transition hover:text-white">
                Log in
              </Link>
            </li>
            <li>
              <Link href="/register" className="transition hover:text-white">
                Create an account
              </Link>
            </li>
            <li>
              <Link href="/account" className="transition hover:text-white">
                My account
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} TurfBook. All rights reserved.</p>
          <p>Built for players, owners, and match day.</p>
        </div>
      </div>
    </footer>
  );
}
