import Link from "next/link";
import { MoveUpRight } from "lucide-react";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500"
      aria-label="TurfBook home"
    >
      <span
        className={`relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl ${
          light ? "bg-lime-300 text-emerald-950" : "bg-emerald-800 text-lime-200"
        }`}
      >
        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current/30" />
        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current/30" />
        <span className="relative h-3.5 w-3.5 rounded-full border-2 border-current" />
      </span>
      <span
        className={`text-xl font-extrabold tracking-tight ${
          light ? "text-white" : "text-slate-950"
        }`}
      >
        Turf<span className={light ? "text-lime-300" : "text-emerald-700"}>Book</span>
      </span>
      <MoveUpRight
        className={`hidden h-3.5 w-3.5 -translate-x-1 translate-y-1 opacity-0 transition group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 sm:block ${
          light ? "text-lime-300" : "text-emerald-700"
        }`}
        aria-hidden="true"
      />
    </Link>
  );
}
