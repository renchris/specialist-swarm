"use client";

import type { PlannerPlan } from "@/lib/swarm/types";
import type { AgentState, AgentStatus } from "./AgentTabs";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import { TraceLog } from "./TraceLog";
import { FindingsList } from "./FindingsList";
import { ArtifactCard } from "./ArtifactCard";

interface AgentPanelProps {
  state: AgentState;
  plan: PlannerPlan | null;
}

const statusMeta: Record<
  AgentStatus,
  { label: string; variant: "default" | "secondary" | "success" | "destructive" | "warning" | "outline"; dot: string }
> = {
  pending: { label: "Pending", variant: "outline", dot: "bg-zinc-400" },
  running: {
    label: "Running",
    variant: "warning",
    dot: "bg-emerald-500 animate-pulse",
  },
  done: { label: "Done", variant: "success", dot: "bg-emerald-500" },
  error: { label: "Error", variant: "destructive", dot: "bg-red-500" },
};

export type { AgentState, AgentStatus };

export function AgentPanel({ state, plan: _plan }: AgentPanelProps) {
  const { agent, status, text, traceSteps, findings, artifacts, report, error } =
    state;
  const meta = statusMeta[status];
  const objectiveBlock = [
    `**Objective**\n\n${agent.objective}`,
    `**Focus questions**\n\n${agent.focusQuestions.map((q) => `- ${q}`).join("\n")}`,
  ].join("\n\n");

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 border-b py-4">
        <div className="min-w-0">
          <CardTitle className="truncate text-base font-semibold">
            {agent.name}
          </CardTitle>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {agent.domain}
          </p>
        </div>
        <Badge className="gap-1.5" variant={meta.variant}>
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", meta.dot)}
          />
          {meta.label}
        </Badge>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 p-0">
        <Conversation className="h-full">
          <ConversationContent className="gap-4 p-4">
            <Reasoning
              defaultOpen={false}
              isStreaming={status === "running" && !report}
            >
              <ReasoningTrigger />
              <ReasoningContent>{objectiveBlock}</ReasoningContent>
            </Reasoning>

            {text.length > 0 ? (
              <Message from="assistant">
                <MessageContent>
                  <MessageResponse>{text}</MessageResponse>
                </MessageContent>
              </Message>
            ) : null}

            <TraceLog steps={traceSteps} />

            <FindingsList findings={findings} />

            {artifacts.map((artifact, idx) => (
              <ArtifactCard
                artifact={artifact}
                key={`${artifact.kind}-${artifact.title}-${idx}`}
              />
            ))}

            {report ? (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Executive summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-0 text-sm">
                  <MessageResponse>{report.executiveSummary}</MessageResponse>
                  <div>
                    <h4 className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Slide bullets
                    </h4>
                    <ul className="list-disc space-y-1 pl-5 text-sm">
                      {report.slideBullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {error ? (
              <Card className="border-destructive/50 bg-destructive/5">
                <CardHeader className="py-3">
                  <CardTitle className="text-sm text-destructive">
                    Agent error
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 text-sm text-destructive">
                  {error}
                </CardContent>
              </Card>
            ) : null}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      </CardContent>
    </Card>
  );
}
