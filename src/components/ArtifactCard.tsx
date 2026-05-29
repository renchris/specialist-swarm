"use client";

import type { Artifact } from "@/lib/swarm/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageResponse } from "@/components/ai-elements/message";
import { CodeBlock } from "@/components/ai-elements/code-block";

interface ArtifactCardProps {
  artifact: Artifact;
}

const KIND_LABEL: Record<Artifact["kind"], string> = {
  table: "Table",
  diagram_mermaid: "Diagram",
  list: "List",
  summary: "Summary",
  snippet: "Snippet",
};

export function ArtifactCard({ artifact }: ArtifactCardProps) {
  const renderBody = () => {
    switch (artifact.kind) {
      case "diagram_mermaid": {
        const fenced = `\`\`\`mermaid\n${artifact.content}\n\`\`\``;
        return <MessageResponse>{fenced}</MessageResponse>;
      }
      case "snippet":
        return <CodeBlock code={artifact.content} language="typescript" />;
      case "table":
      case "summary":
      case "list":
      default:
        return <MessageResponse>{artifact.content}</MessageResponse>;
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 py-3">
        <CardTitle className="text-sm font-medium">
          {artifact.title}
        </CardTitle>
        <Badge className="text-[10px] uppercase" variant="outline">
          {KIND_LABEL[artifact.kind]}
        </Badge>
      </CardHeader>
      <CardContent className="pt-0 text-sm">{renderBody()}</CardContent>
    </Card>
  );
}
