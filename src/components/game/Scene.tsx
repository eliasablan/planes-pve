"use client";

import { Canvas, type RootState } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EnemyDirections } from "./EnemyDirections";
import { Environment } from "./Environment";
import { Airplane } from "./Airplane";
import { EXPLOSION_DURATION_MS, PveDirector } from "./PveDirector";
import { useGameStore } from "@/store/useGameStore";
import { HUD } from "../ui/HUD";
import { useDisplaySettings } from "../ui/GameDisplayControls";
import { GameOver } from "../ui/GameOver";
import { PauseMenu } from "../ui/PauseMenu";
import { pauseRun, resetRun, resumeRun, startRun } from "@/lib/runLifecycle";
import { stopGameAudio, unlockGameAudio } from "@/lib/gameAudio";

function configureRenderer(state: RootState) {
  const { gl } = state;
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.06;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
}

export default function Scene({ onExit }: { onExit?: () => void }) {
  const { settings, update, dpr } = useDisplaySettings();
  const overlay = useRef<HTMLCanvasElement>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const gameStatus = useGameStore(state => state.gameStatus);
  const hp = useGameStore(state => state.hp);
  const paused = useGameStore(state => state.paused);
  const isFinished = hp <= 0 || gameStatus === "finished";
  const explosionTime = useGameStore(state =>
    state.flightLoss === "crash" || state.flightLoss === "enemy" ? state.endTime : null
  );
  const [explosionShown, setExplosionShown] = useState(false);
  const showResults = isFinished && (explosionTime === null || explosionShown);

  useEffect(() => {
    if (explosionTime === null) return;
    const timer = window.setTimeout(() => setExplosionShown(true), EXPLOSION_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [explosionTime]);

  useEffect(() => stopGameAudio, []);

  useEffect(() => {
    const togglePause = (event: KeyboardEvent) => {
      const windowedEscape = event.key === "Escape" && !document.fullscreenElement;
      if ((event.code !== "KeyP" && !windowedEscape) || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        (event.target instanceof HTMLElement && event.target.matches("input,select,textarea,[contenteditable]"))) return;
      if (useGameStore.getState().paused) {
        resumeRun();
        document.querySelector<HTMLElement>("[data-game-shell]")?.focus({ preventScroll: true });
      } else {
        pauseRun();
      }
    };
    window.addEventListener("keydown", togglePause);
    return () => window.removeEventListener("keydown", togglePause);
  }, []);

  const handleRestart = () => {
    setExplosionShown(false);
    resetRun();
    unlockGameAudio();
    setCountdown(null);
  };

  const handleExit = () => {
    resetRun();
    onExit?.();
  };

  return (
    <div data-game-shell tabIndex={-1} className="outline-none absolute inset-0 h-screen w-screen overflow-hidden bg-black select-none">
      {!showResults && (
        <>
          <Canvas
            shadows="percentage"
            dpr={dpr}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
            }}
            onCreated={configureRenderer}
            camera={{ position: [0, 5, 10], fov: 60 }}
          >
            <Suspense fallback={null}>
              <Physics gravity={[0, 0, 0]} paused={paused || isFinished}>
                <Environment />
                <Airplane explosionTime={explosionTime} onCountdown={setCountdown} onReady={startRun} />
                {gameStatus === "playing" && <>
                  <PveDirector />
                  <EnemyDirections overlay={overlay} />
                </>}
              </Physics>
            </Suspense>
          </Canvas>
          {isFinished ? null : gameStatus === "playing" ? (
            <>
              <canvas ref={overlay} aria-hidden width={800} height={800}
                style={{ width: `min(64vmin, ${4.3 * settings.hudScale}px)` }}
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
              <HUD display={settings} onDisplayChange={update} />
            </>
          ) : (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center pt-[8dvh] text-wf-ink [text-shadow:0_2px_12px_black]">
              {countdown === null ? (
                <p className="absolute inset-0 grid place-items-center bg-black text-sm text-wf-dim">Preparing your aircraft…</p>
              ) : (
                <>
                  <span className="text-sm font-medium uppercase tracking-[.24em]">Flight starts in</span>
                  <span key={countdown} className="countdown-digit text-[clamp(3rem,10dvh,6rem)] font-light leading-none tabular-nums">{countdown}</span>
                </>
              )}
            </div>
          )}
        </>
      )}

      {paused && !isFinished && <PauseMenu onExit={handleExit} />}
      {showResults && <GameOver onRestart={handleRestart} onExit={handleExit} />}
    </div>
  );
}
