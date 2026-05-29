"use client";

import type {
  AgentReport,
  Artifact,
  Finding,
  PlannerAgent,
  TraceStep,
} from "@/lib/swarm/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";

export type AgentStatus = "pending" | "running" | "done" | "error";

export interface AgentState {
  agent: PlannerAgent;
  status: AgentStatus;
  text: string;
  traceSteps: TraceStep[];
  findings: Finding[];
  artifacts: Artifact[];
  report: AgentReport | null;
  error: string | null;
}

interface AgentTabsProps {
  agents: PlannerAgent[];
  statuses: Record<string, AgentStatus>;
  findingsCounts: Record<string, number>;
  activeId: string | null;
  onSelect: (id: string) => void;
  hasSynthesis: boolean;
}

const SYNTHESIS_ID = "__synthesis__";

const dotClassForStatus = (status: AgentStatus | undefined): string => {
  switch (status) {
    case "running":
      return "bg-emerald-500 animate-pulse";
    case "done":
      return "bg-emerald-500";
    case "error":
      return "bg-red-500";
    default:
      return "bg-zinc-400";
  }
};

export function AgentTabs({
  agents,
  statuses,
  findingsCounts,
  activeId,
  onSelect,
  hasSynthesis,
}: AgentTabsProps) {
  return (
    <nav
      aria-label="Agents"
      className="flex flex-col gap-0.5 py-2 text-sm"
    >
      {agents.map((agent) => {
        const status = statuses[agent.id];
        const count = findingsCounts[agent.id] ?? 0;
        const isActive = activeId === agent.id;
        return (
          <button
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left transition-colors",
              "hover:bg-accent/30",
              isActive ? "bg-accent/40 text-foreground" : "text-muted-foreground"
            )}
            key={agent.id}
            onClick={() => onSelect(agent.id)}
            type="button"
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                dotClassForStatus(status)
              )}
            />
            <span className="flex-1 truncate">{agent.name}</span>
            {count > 0 ? (
              <Badge
                className="ml-auto h-5 min-w-5 px-1.5 text-[10px]"
                variant="outline"
              >
                {count}
              </Badge>
            ) : null}
          </button>
        );
      })}
      {hasSynthesis ? (
        <button
          aria-current={activeId === SYNTHESIS_ID ? "page" : undefined}
          className={cn(
            "mt-2 flex w-full items-center gap-2.5 rounded-md border-t border-border/60 px-3 pt-3 pb-2 text-left transition-colors",
            "hover:bg-accent/30",
            activeId === SYNTHESIS_ID
              ? "bg-accent/40 text-foreground"
              : "text-muted-foreground"
          )}
          onClick={() => onSelect(SYNTHESIS_ID)}
          type="button"
        >
          <Sparkles aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="flex-1 truncate">Synthesis</span>
        </button>
      ) : null}
    </nav>
  );
}

export { SYNTHESIS_ID };
