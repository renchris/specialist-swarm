"use client";

import type { Finding } from "@/lib/swarm/types";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Eye,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";

interface FindingsListProps {
  findings: Finding[];
}

type Category = Finding["category"];

const categoryMeta: Record<
  Category,
  { Icon: LucideIcon; tone: string; label: string }
> = {
  strength: {
    Icon: CheckCircle2,
    tone: "text-emerald-600 dark:text-emerald-400",
    label: "Strengths",
  },
  risk: {
    Icon: AlertTriangle,
    tone: "text-red-600 dark:text-red-400",
    label: "Risks",
  },
  gap: {
    Icon: CircleDashed,
    tone: "text-amber-600 dark:text-amber-400",
    label: "Gaps",
  },
  open_question: {
    Icon: HelpCircle,
    tone: "text-blue-600 dark:text-blue-400",
    label: "Open questions",
  },
  observation: {
    Icon: Eye,
    tone: "text-zinc-500 dark:text-zinc-400",
    label: "Observations",
  },
};

const severityVariant = (
  severity: Finding["severity"]
): "default" | "secondary" | "warning" | "destructive" => {
  switch (severity) {
    case "critical":
    case "high":
      return "destructive";
    case "medium":
      return "warning";
    default:
      return "secondary";
  }
};

const CATEGORY_ORDER: Category[] = [
  "risk",
  "gap",
  "open_question",
  "strength",
  "observation",
];

export function FindingsList({ findings }: FindingsListProps) {
  if (findings.length === 0) {
    return (
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Findings (0)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 text-xs text-muted-foreground">
          No findings yet.
        </CardContent>
      </Card>
    );
  }

  const grouped = new Map<Category, Finding[]>();
  for (const f of findings) {
    const arr = grouped.get(f.category) ?? [];
    arr.push(f);
    grouped.set(f.category, arr);
  }

  return (
    <Card>
      <CardHeader className="py-3">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Findings ({findings.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        {CATEGORY_ORDER.filter((c) => grouped.has(c)).map((category) => {
          const { Icon, tone, label } = categoryMeta[category];
          const items = grouped.get(category) ?? [];
          return (
            <div key={category}>
              <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                <Icon className={cn("size-3.5", tone)} />
                {label} ({items.length})
              </h4>
              <ul className="space-y-2">
                {items.map((f, idx) => (
                  <li
                    className="flex gap-2 text-sm"
                    key={`${category}-${idx}`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn("mt-0.5 size-4 shrink-0", tone)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-semibold text-foreground">
                          {f.claim}
                        </span>
                        {f.severity ? (
                          <Badge
                            className="h-4 px-1.5 text-[10px] uppercase"
                            variant={severityVariant(f.severity)}
                          >
                            {f.severity}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs italic text-muted-foreground">
                        {f.evidence}
                        {f.sourceDocId ? (
                          <span className="not-italic"> — from {f.sourceDocId}</span>
                        ) : null}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
