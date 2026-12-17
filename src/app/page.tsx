"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { resetRun } from "@/lib/runLifecycle";
import { unlockGameAudio } from "@/lib/gameAudio";
import { FlightControls } from "@/components/ui/FlightControls";
import { ArrowUpRight } from "lucide-react";
import { IslandBackdrop } from "@/components/ui/IslandBackdrop";
import { SiteNav } from "@/components/ui/SiteNav";

const AircraftPreview = dynamic(() => import("@/components/game/AircraftPreview"), { ssr: false });

const Scene = dynamic(() => import("@/components/game/Scene"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-dvh items-center justify-center bg-black text-sm text-wf-dim">
      Preparing your aircraft…
    </div>
  ),
});

export default function Home() {
  const [inRun, setInRun] = useState(false);

  const startRun = () => {
    resetRun();
    unlockGameAudio();
    setInRun(true);
  };

  if (inRun) {
    return <Scene onExit={() => setInRun(false)} />;
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-black text-wf-ink">
      <IslandBackdrop className="absolute inset-0 h-full w-full" />

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1440px] flex-col justify-between gap-4 p-4 sm:p-6">
        <SiteNav />

        <div className="grid items-end gap-7 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_330px]">
          <section className="w-full max-w-[740px]">
            <h1 className="sr-only">Skybound Survival</h1>
            <div aria-hidden className="aircraft-preview pointer-events-none relative aspect-[2.25]">
              <AircraftPreview />
            </div>
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
              <button onClick={startRun} className="group inline-flex min-h-13 w-full shrink-0 items-center justify-between gap-10 bg-wf-ink px-6 text-lg font-semibold text-black hover:bg-white sm:w-auto">
                Take off <ArrowUpRight aria-hidden className="size-5 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
              <p className="max-w-[32ch] text-center text-base leading-6 text-wf-ink [text-shadow:0_1px_4px_black] sm:text-left">
                Defend the island. Survive as many waves as you can.
              </p>
            </div>
          </section>

          <aside className="wf-frame bg-black/85 p-5">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-wf-dim">Flight controls</h2>
            <FlightControls compact />
            <p className="mt-4 border-t border-wf-hair pt-4 text-[15px] leading-7">
              Press <kbd className="wf-key">P</kbd> in flight to pause and see how to play.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
