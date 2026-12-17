"use client";

import { useGameStore } from "@/store/useGameStore";
import {
  isValidArcadeName,
  normalizeArcadeName,
  qualifiesForScoreboard,
} from "@/lib/scoreboard";
import { getCurrentRunSession, type RunSnapshot } from "@/lib/scoreService";
import { globalScoreboardQuery, saveArcadeNameMutation } from "@/lib/scoreQueries";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useShallow } from "zustand/react/shallow";
import { Home, RotateCcw, Save } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { GlobalScoreboardPanel } from "./GlobalScoreboardPanel";

const noSession: RunSnapshot = { status: "error", error: "This run was not registered. Please start a new run." };
const emptySubscribe = () => () => {};
const getNoSession = () => noSession;

export function GameOver({
  onRestart,
  onExit,
}: {
  onRestart: () => void;
  onExit?: () => void;
}) {
  const { score, localKills, wave, startTime, endTime, flightLoss } = useGameStore(useShallow(state => ({
    score: state.score, localKills: state.localKills, wave: state.wave, startTime: state.startTime, endTime: state.endTime, flightLoss: state.flightLoss,
  })));
  const [session] = useState(getCurrentRunSession);
  const sync = useSyncExternalStore(session?.subscribe ?? emptySubscribe, session?.getSnapshot ?? getNoSession, getNoSession);
  const { data: scores, error: rankingError } = useQuery(globalScoreboardQuery);
  const queryClient = useQueryClient();
  const saveScore = useMutation(saveArcadeNameMutation(queryClient, session));
  const [name, setName] = useState("ACE");
  const [nameLocked, setNameLocked] = useState(false);
  const savedScoreId = saveScore.data?.runId;
  const durationMs = Math.max(0, (endTime ?? startTime ?? 0) - (startTime ?? endTime ?? 0));
  const seconds = Math.floor(durationMs / 1000);
  const flightTime = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
  const loss = flightLoss === "crash" ? "Aircraft crashed" : flightLoss === "boundary" ? "Lost outside combat zone" : flightLoss === "enemy" ? "Shot down" : "Aircraft destroyed";
  const run = { score, wave, kills: localKills, durationMs };
  const qualifies = !savedScoreId && scores !== undefined && (nameLocked || qualifiesForScoreboard(run, scores));
  const normalizedName = normalizeArcadeName(name);
  const canSave = qualifies && isValidArcadeName(normalizedName) && sync.status === "synced" && !saveScore.isPending;

  const handleNameChange = (value: string) => {
    setName(normalizeArcadeName(value));
    saveScore.reset();
  };

  const handleSaveScore = () => {
    if (!canSave || !session) return;
    setNameLocked(true);
    saveScore.mutate(normalizedName);
  };

  return (
    <div data-loss={flightLoss} className="flight-end fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/85 p-4 text-wf-ink sm:p-6">
      <div className="wf-frame debrief relative my-auto w-full max-w-6xl shrink-0 bg-black/90 p-4 sm:p-7">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center">
          <div>
            <header className="mb-5 border-b border-wf-hair pb-5">
              <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-wf-danger">{loss}</p>
              <h2 className="text-5xl font-light leading-none sm:text-6xl">Flight report</h2>
            </header>

            <dl className="grid grid-cols-2 gap-3">
              <Debrief label="Score" value={score.toString().padStart(6, "0")} />
              <Debrief label="Flight time" value={flightTime} />
              <Debrief label="Wave reached" value={wave.toString().padStart(2, "0")} />
              <Debrief label="Kills" value={localKills.toString().padStart(2, "0")} />
            </dl>

            <section className="mt-5 border-t border-wf-hair pt-4">
              {sync.status === "error" ? <div role="alert" className="mb-4 space-y-2 text-sm text-wf-danger">
                <p>{sync.error}</p>
                {session && <button className="wf-button px-3 py-2" onClick={() => { void session.sync().catch(() => {}); }}>Retry run sync</button>}
              </div> : sync.status !== "synced" ? <p role="status" className="mb-4 text-sm text-wf-dim">Recording your flight…</p> : null}

              {qualifies ? (
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-wf-dim" htmlFor="arcade-name">
                    Enter your pilot name for the global top 10
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="arcade-name"
                      value={name}
                      disabled={nameLocked}
                      onChange={(event) => handleNameChange(event.target.value)}
                      maxLength={12}
                      className="h-12 min-w-0 flex-1 border border-wf-line bg-black px-4 text-lg uppercase tracking-[0.12em] text-wf-ink outline-none placeholder:text-wf-hair focus:border-wf-ink"
                      placeholder="ACE"
                    />
                    <button
                      onClick={handleSaveScore}
                      disabled={!canSave}
                      className="wf-button inline-flex h-12 items-center justify-center gap-2 px-4 text-sm font-medium"
                    >
                      <Save className="h-4 w-4" />
                      {saveScore.isPending ? "Saving…" : nameLocked ? "Retry save" : "Save score"}
                    </button>
                  </div>
                  <p className="text-sm text-wf-dim">3–12 letters or numbers</p>
                  {saveScore.error ? <p role="alert" className="text-sm text-wf-danger">{saveScore.error.message}</p> : null}
                </div>
              ) : (
                <p className="text-sm leading-6 text-wf-dim">
                  {savedScoreId ? (saveScore.data?.inTopTen ? "Score saved to the global top 10." : "Score saved. Other runs have moved ahead in the top 10.") :
                    score === 0 ? "Shoot down an enemy to earn your first points." :
                    scores === undefined ? (rankingError ? "Leaderboard unavailable." : "Checking your rank…") : "This run did not enter the global top 10."}
                </p>
              )}
            </section>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={onRestart}
                className="inline-flex h-14 flex-1 items-center justify-center gap-3 bg-wf-ink px-5 text-base font-semibold text-black transition hover:bg-white"
              >
                <RotateCcw className="h-5 w-5" />
                Fly again
              </button>
              {onExit && (
                <button onClick={onExit} className="wf-button inline-flex h-14 flex-1 items-center justify-center gap-3 px-5 text-base font-medium">
                  <Home className="h-5 w-5" />
                  Start screen
                </button>
              )}
            </div>
          </div>
          <section className="min-w-0" aria-label="Global top 10">
            <h3 className="mb-4 text-xl font-medium">Global top 10</h3>
            <GlobalScoreboardPanel highlightId={savedScoreId} compact />
          </section>
        </div>
      </div>
    </div>
  );
}

function Debrief({ label, value }: { label: string; value: string }) {
  return (
    <div className="wf-frame px-3 py-2.5">
      <dt className="text-sm font-medium text-wf-dim">{label}</dt>
      <dd className="mt-1 text-2xl font-light leading-none tabular-nums sm:text-3xl">{value}</dd>
    </div>
  );
}
