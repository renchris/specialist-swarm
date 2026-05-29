'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ChatStatus } from "ai";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { GoalInput } from "@/components/GoalInput";
import { DataRoomPanel } from "@/components/DataRoomPanel";
import { HELIOS_LABS_DATAROOM } from "@/lib/dataroom/sample";
import { useSwarm, type AgentState, type AgentStatus } from "@/hooks/useSwarm";
import type { PlannerAgent, PlannerPlan, Synthesis } from "@/lib/swarm/types";

// NOTE: swarm-panels teammate authors these components in wave 2.
// Local stubs keep typecheck green pre-merge. Lead replaces the stub
// declarations below with real imports at merge time:
//   import { AgentTabs } from "@/components/AgentTabs";
//   import { AgentPanel } from "@/components/AgentPanel";
//   import { SynthesisPanel } from "@/components/SynthesisPanel";
type SynthesisTabId = "__synthesis__";
const SYNTHESIS_TAB: SynthesisTabId = "__synthesis__";

interface AgentTabsProps {
  agents: PlannerAgent[];
  activeId: string | null;
  onSelect: (id: string) => void;
  statuses: Record<string, AgentStatus>;
  findingsCounts: Record<string, number>;
  hasSynthesis: boolean;
}
function AgentTabs(_props: AgentTabsProps) {
  return null;
}

interface AgentPanelProps {
  state: AgentState;
  plannerPlan: PlannerPlan | null;
}
function AgentPanel(_props: AgentPanelProps) {
  return null;
}

interface SynthesisPanelProps {
  synthesis: Synthesis | null;
  synthesisText: string;
  agents: AgentState[];
}
function SynthesisPanel(_props: SynthesisPanelProps) {
  return null;
}

function statusToChat(status: "idle" | "running" | "done" | "error"): ChatStatus {
  if (status === "running") return "streaming";
  if (status === "error") return "error";
  return "ready";
}

function statusLabel(status: "idle" | "running" | "done" | "error") {
  if (status === "idle") return "Idle";
  if (status === "running") return "Running";
  if (status === "done") return "Done";
  return "Error";
}

function statusDotClass(status: "idle" | "running" | "done" | "error") {
  if (status === "running") return "bg-primary pulse-dot";
  if (status === "done") return "bg-primary";
  if (status === "error") return "bg-destructive";
  return "bg-muted-foreground/60";
}

export default function RunPage() {
  const { state, run, reset } = useSwarm();
  const [activeId, setActiveId] = useState<string | SynthesisTabId | null>(null);
  const [inputCollapsed, setInputCollapsed] = useState(false);

  useEffect(() => {
    if (activeId) return;
    const firstRunning = state.agentOrder.find(
      (id) => state.agents[id]?.status === "running",
    );
    if (firstRunning) setActiveId(firstRunning);
  }, [activeId, state.agentOrder, state.agents]);

  useEffect(() => {
    if (state.synthesis) setActiveId(SYNTHESIS_TAB);
  }, [state.synthesis]);

  const handleRun = useCallback(
    (goal: string, dimensions: string[]) => {
      reset();
      setActiveId(null);
      setInputCollapsed(true);
      void run({ goal, dimensions, dataRoom: HELIOS_LABS_DATAROOM });
    },
    [run, reset],
  );

  const handleReset = useCallback(() => {
    reset();
    setActiveId(null);
    setInputCollapsed(false);
  }, [reset]);

  const agents = useMemo<PlannerAgent[]>(
    () => state.agentOrder.map((id) => state.agents[id]!.agent),
    [state.agentOrder, state.agents],
  );
  const statuses = useMemo<Record<string, AgentStatus>>(() => {
    const out: Record<string, AgentStatus> = {};
    for (const id of state.agentOrder) out[id] = state.agents[id]!.status;
    return out;
  }, [state.agentOrder, state.agents]);
  const findingsCounts = useMemo<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    for (const id of state.agentOrder) out[id] = state.agents[id]!.findings.length;
    return out;
  }, [state.agentOrder, state.agents]);
  const agentStates = useMemo<AgentState[]>(
    () => state.agentOrder.map((id) => state.agents[id]!),
    [state.agentOrder, state.agents],
  );

  const showSynthesis = activeId === SYNTHESIS_TAB;
  const activeAgent =
    activeId && activeId !== SYNTHESIS_TAB ? state.agents[activeId] : null;
  const chatStatus = statusToChat(state.status);
  const hasStarted = state.status !== "idle";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-border/60 border-b bg-background/85 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link href="/" className="block">
            <Logo />
          </Link>
          <span
            className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs"
            aria-live="polite"
          >
            <span className={`size-1.5 rounded-full ${statusDotClass(state.status)}`} />
            <span className="text-muted-foreground">{statusLabel(state.status)}</span>
          </span>
          {state.globalError && (
            <span className="text-destructive text-xs">{state.globalError}</span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={state.status === "running"}
        >
          Reset
        </Button>
      </header>

      <main className="grid flex-1 grid-rows-[auto_1fr] gap-4 px-4 py-4">
        <section className="flex flex-col gap-2">
          {!inputCollapsed ? (
            <GoalInput
              status={chatStatus}
              onRun={handleRun}
              disabled={state.status === "running"}
            />
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-sm">
              <span className="line-clamp-1 text-muted-foreground">
                <span className="font-medium text-foreground">Goal:</span> {state.goal}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setInputCollapsed(false)}
                disabled={state.status === "running"}
              >
                Edit
              </Button>
            </div>
          )}
        </section>

        <section className="grid min-h-0 gap-4 md:grid-cols-[280px_1fr]">
          <aside className="flex min-h-0 flex-col gap-3">
            <DataRoomPanel docs={HELIOS_LABS_DATAROOM} />
            <AgentTabs
              agents={agents}
              activeId={activeId === SYNTHESIS_TAB ? null : activeId}
              onSelect={(id: string) =>
                setActiveId(id === SYNTHESIS_TAB ? SYNTHESIS_TAB : id)
              }
              statuses={statuses}
              findingsCounts={findingsCounts}
              hasSynthesis={Boolean(state.synthesis) || state.synthesisText.length > 0}
            />
          </aside>

          <div className="min-h-0 overflow-hidden rounded-lg border border-border/70 bg-card">
            {!hasStarted && <EmptyState />}
            {hasStarted && !state.plan && !state.globalError && (
              <PlanningState text={state.plannerThinking} />
            )}
            {hasStarted && state.plan && showSynthesis && (
              <SynthesisPanel
                synthesis={state.synthesis}
                synthesisText={state.synthesisText}
                agents={agentStates}
              />
            )}
            {hasStarted && state.plan && !showSynthesis && activeAgent && (
              <AgentPanel state={activeAgent} plannerPlan={state.plan} />
            )}
            {hasStarted && state.plan && !showSynthesis && !activeAgent && (
              <WaitingForAgent />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-10 text-center text-muted-foreground">
      <div className="font-medium text-foreground text-lg">No swarm yet</div>
      <p className="max-w-md text-sm">
        Describe your due-diligence goal above, pick a few dimensions, and hit run.
        The planner will spin up domain agents in parallel.
      </p>
    </div>
  );
}

function PlanningState({ text }: { text: string }) {
  return (
    <div className="flex h-full flex-col gap-3 p-6">
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <span className="size-1.5 rounded-full bg-primary pulse-dot" />
        Planner thinking…
      </div>
      <pre className="prose-tight overflow-auto whitespace-pre-wrap break-words font-mono text-muted-foreground text-xs">
        {text || "Decomposing the goal into domain subagents…"}
      </pre>
    </div>
  );
}

function WaitingForAgent() {
  return (
    <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
      Waiting for the first agent to start…
    </div>
  );
}
