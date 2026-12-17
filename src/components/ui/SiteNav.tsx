import Link from "next/link";
import { BookOpen, Plane, Trophy, Layers } from "lucide-react";

const LINKS = [
  { href: "/docs", label: "How to play", icon: BookOpen },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/docs/assets", label: "Credits", icon: Layers },
] as const;

export function SiteNav({ current }: { current?: (typeof LINKS)[number]["href"] }) {
  return (
    <nav aria-label="Main" className="flex flex-wrap items-stretch justify-between gap-3 text-sm sm:text-base">
      <Link href="/" className="flex items-center gap-3 py-2 font-semibold uppercase tracking-widest">
        <Plane className="size-5" aria-hidden /> Skybound <span className="font-normal text-wf-dim">{"// Survival"}</span>
      </Link>
      <div className="wf-frame flex flex-wrap items-stretch divide-x divide-wf-hair bg-black/80">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={current === href ? "page" : undefined}
            className="flex items-center gap-2 px-2.5 py-3 transition-colors hover:bg-white/15 aria-[current=page]:bg-wf-ink aria-[current=page]:text-black sm:px-5">
            <Icon className="hidden size-4 sm:block" aria-hidden />{label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
