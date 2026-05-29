"use client";

import type { PlannerAgent, Slide } from "@/lib/swarm/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SlideCardProps {
  slide: Slide;
  index: number;
  agents: PlannerAgent[];
}

export function SlideCard({ slide, index, agents }: SlideCardProps) {
  const sourceNames = slide.sourceAgentIds
    .map((id) => agents.find((a) => a.id === id)?.name ?? id)
    .filter(Boolean);

  return (
    <Card className="relative min-h-[200px] overflow-hidden">
      <Badge
        className="absolute right-3 top-3 text-[10px] uppercase tracking-wide"
        variant="outline"
      >
        Slide {index + 1}
      </Badge>
      <CardContent className="flex h-full flex-col gap-3 p-5 pt-5">
        <div className="pr-20">
          <h3 className="text-lg font-semibold leading-tight">{slide.title}</h3>
          {slide.subtitle ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {slide.subtitle}
            </p>
          ) : null}
        </div>
        <ul className="flex-1 list-disc space-y-1.5 pl-5 text-sm">
          {slide.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
        {sourceNames.length > 0 ? (
          <p className="mt-auto text-[11px] text-muted-foreground">
            Sourced from: {sourceNames.join(", ")}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
