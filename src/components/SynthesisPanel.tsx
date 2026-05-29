"use client";

import type { PlannerAgent, Synthesis } from "@/lib/swarm/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SlideCard } from "./SlideCard";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

interface SynthesisPanelProps {
  synthesis: Synthesis;
  agents: PlannerAgent[];
}

type GoRec = Synthesis["goRecommendation"];

const goMeta: Record<
  GoRec,
  { label: string; variant: "success" | "warning" | "default" | "destructive" }
> = {
  proceed: { label: "Proceed", variant: "success" },
  proceed_with_conditions: {
    label: "Proceed with conditions",
    variant: "warning",
  },
  deeper_diligence: { label: "Deeper diligence", variant: "default" },
  pass: { label: "Pass", variant: "destructive" },
};

export function SynthesisPanel({ synthesis, agents }: SynthesisPanelProps) {
  const meta = goMeta[synthesis.goRecommendation];
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <Card>
        <CardContent className="flex flex-col gap-3 p-6 sm:flex-row sm:items-start sm:justify-between">
          <h2 className="text-2xl font-semibold leading-tight">
            {synthesis.headline}
          </h2>
          <Badge className="shrink-0 text-sm" variant={meta.variant}>
            {meta.label}
          </Badge>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <AlertTriangle className="size-3.5 text-red-600 dark:text-red-400" />
              Top risks
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              {synthesis.topRisks.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-3">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              Top strengths
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              {synthesis.topStrengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Slide deck ({synthesis.slides.length})
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          {synthesis.slides.map((slide, i) => (
            <SlideCard agents={agents} index={i} key={i} slide={slide} />
          ))}
        </div>
      </div>
    </div>
  );
}
