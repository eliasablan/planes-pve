"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { resetRun } from "@/lib/runLifecycle";
import { unlockGameAudio } from "@/lib/gameAudio";
import { FlightControls } from "@/components/ui/FlightControls";
import { ArrowUpRight, Keyboard } from "lucide-react";
import { HomeArcade } from "@/components/ui/HomeArcade";
import "./home.css";
import { SiteNav } from "@/components/ui/SiteNav";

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
    <main className="hangar">
      <HomeArcade />
      <SiteNav />
      <section className="launch">
        <h1>Skybound <span>Survival</span></h1>
        <p>Defend the island. Survive as many waves as you can.</p>
        <button onClick={startRun}>
          Take off <ArrowUpRight aria-hidden size={24} />
        </button>
      </section>
      <details className="controls">
        <summary><Keyboard aria-hidden size={20} />Flight controls</summary>
        <div className="wf-frame bg-black/95 p-5">
          <FlightControls compact />
          <p className="mt-4 border-t border-wf-hair pt-4 text-sm">
            Press <kbd className="wf-key">P</kbd> in flight to pause and see how to play.
          </p>
        </div>
      </details>
    </main>
  );
}
