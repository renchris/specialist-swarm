"use client";

import { useState } from "react";
import type { TraceStep } from "@/lib/swarm/types";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { CodeBlock } from "@/components/ai-elements/code-block";
import { ChevronDown, ChevronRight } from "lucide-react";

interface TraceLogProps {
  steps: TraceStep[];
}

const kindColor: Record<TraceStep["kind"], string> = {
  thought: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
  tool_call: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
  tool_result:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  finding:
    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  artifact:
    "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  report: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
};

const formatTime = (ts: number): string => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

function TraceRow({ step }: { step: TraceStep }) {
  const [open, setOpen] = useState(false);
  const hasDetail = Boolean(step.detail);
  return (
    <li className="border-border/60 border-b last:border-b-0">
      <button
        className={cn(
          "flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors hover:bg-accent/20",
          !hasDetail && "cursor-default"
        )}
        disabled={!hasDetail}
        onClick={() => hasDetail && setOpen((v) => !v)}
        type="button"
      >
        {hasDetail ? (
          open ? (
            <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
          )
        ) : (
          <span aria-hidden="true" className="size-3 shrink-0" />
        )}
        <span className="font-mono text-[10px] text-muted-foreground">
          {formatTime(step.ts)}
        </span>
        <span
          className={cn(
            "rounded border px-1.5 py-0.5 font-mono text-[10px]",
            kindColor[step.kind]
          )}
        >
          {step.kind}
        </span>
        <span className="flex-1 truncate text-foreground/90">{step.label}</span>
      </button>
      {hasDetail && open ? (
        <div className="px-3 pb-2">
          <CodeBlock code={step.detail ?? ""} language="json" />
        </div>
      ) : null}
    </li>
  );
}

export function TraceLog({ steps }: TraceLogProps) {
  const [open, setOpen] = useState(true);
  return (
    <Card className="overflow-hidden">
      <Collapsible onOpenChange={setOpen} open={open}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer flex-row items-center justify-between space-y-0 py-3">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Trace ({steps.length})
            </CardTitle>
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                open ? "rotate-180" : "rotate-0"
              )}
            />
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="p-0">
            {steps.length === 0 ? (
              <p className="px-3 py-4 text-xs text-muted-foreground">
                No trace yet.
              </p>
            ) : (
              <ul>
                {steps.map((step) => (
                  <TraceRow key={step.id} step={step} />
                ))}
              </ul>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
