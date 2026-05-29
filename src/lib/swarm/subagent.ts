import { anthropic } from "@ai-sdk/anthropic";
import { generateObject, stepCountIs, streamText } from "ai";
import {
  AgentReportSchema,
  type AgentReport,
  type Artifact,
  type Finding,
  type PlannerAgent,
  type SwarmDocument,
} from "./types";
import { buildAgentTools } from "./dataroom-tools";

const AGENT_MODEL = process.env.ANTHROPIC_AGENT_MODEL ?? "claude-sonnet-4-6";

export type SubagentCallbacks = {
  onText: (delta: string) => void;
  onToolCall: (info: { name: string; input: unknown }) => void;
  onToolResult: (info: { name: string; output: unknown }) => void;
  onFinding: (f: Finding) => void;
  onArtifact: (a: Artifact) => void;
};

export async function runSubagent(opts: {
  goal: string;
  agent: PlannerAgent;
  dataRoom: SwarmDocument[];
  cb: SubagentCallbacks;
}): Promise<AgentReport> {
  const { goal, agent, dataRoom, cb } = opts;
  const findings: Finding[] = [];
  const artifacts: Artifact[] = [];

  const tools = buildAgentTools({
    dataRoom,
    onEvent: (evt) => {
      if (evt.kind === "tool_call") cb.onToolCall({ name: evt.name, input: evt.input });
      else if (evt.kind === "tool_result") cb.onToolResult({ name: evt.name, output: evt.output });
    },
    onFinding: (f) => {
      findings.push(f);
      cb.onFinding(f);
    },
    onArtifact: (a) => {
      artifacts.push(a);
      cb.onArtifact(a);
    },
  });

  const system = `You are ${agent.name}, a domain-specialist subagent in a Specialist Swarm.

Your domain: ${agent.domain}
Your objective: ${agent.objective}
Your focus questions:
${agent.focusQuestions.map((q, i) => `  ${i + 1}. ${q}`).join("\n")}

Your deliverables:
${agent.deliverables.map((d) => `  • ${d}`).join("\n")}

You have access to the FULL shared data room via tools. You do NOT see other agents' work.

Workflow you MUST follow:
1. Call listDocuments to see what's in the data room.
2. Call searchDataRoom 2-6 times on terms specific to your domain. Read the resulting snippets carefully.
3. Call readDocument on the 1-3 documents most relevant to your domain (do NOT read everything — be selective).
4. Throughout, call recordFinding for each substantive claim (target 4-8 findings). Each finding MUST cite a direct quote or specific reference from the data room. Categories: strength, risk, gap, open_question, observation.
5. Call recordArtifact 1-3 times for slide-ready content: a markdown table of findings, a mermaid diagram if relevant, a summary block, etc.
6. When you've gathered enough evidence, stop calling tools and write a short closing paragraph (3-5 sentences) — that's the signal you're done.

Style:
- Be terse and evidence-led. Every claim cites the data room. Never speculate beyond what's in the documents.
- Severity for risks: low (minor), medium (deserves a slide row), high (would change the recommendation), critical (deal-breaker).
- Mermaid diagrams: use simple flowchart LR or graph TD syntax. Keep nodes ≤ 6.`;

  const result = streamText({
    model: anthropic(AGENT_MODEL),
    system,
    prompt: `User's overall goal:
"""
${goal}
"""

Your slide hint: ${agent.slideHint}

Begin your investigation. Use the tools.`,
    tools,
    stopWhen: stepCountIs(14),
  });

  for await (const part of result.fullStream) {
    if (part.type === "text-delta") {
      cb.onText(part.text);
    }
  }
  // Drain to ensure usage settles
  await result.text;

  const trailing = await generateObject({
    model: anthropic(AGENT_MODEL),
    schema: AgentReportSchema,
    system: `Compose the final structured report for the ${agent.name} subagent. Use ONLY the findings and artifacts already recorded; do not invent new ones.`,
    prompt: `Findings recorded so far (${findings.length}):
${findings.map((f, i) => `${i + 1}. [${f.category}${f.severity ? "/" + f.severity : ""}] ${f.claim} — evidence: ${f.evidence}`).join("\n") || "(none)"}

Artifacts recorded (${artifacts.length}):
${artifacts.map((a, i) => `${i + 1}. [${a.kind}] ${a.title}`).join("\n") || "(none)"}

Compose: executiveSummary (3-5 sentences), findings (reuse the recorded ones), artifacts (reuse the recorded ones), slideBullets (3-8 punchy bullets ready to paste onto a slide), openItems (optional follow-ups).`,
  });

  // Reuse recorded findings / artifacts to keep traceability (the LLM may have re-summarized)
  return {
    ...trailing.object,
    findings: findings.length ? findings : trailing.object.findings,
    artifacts: artifacts.length ? artifacts : trailing.object.artifacts,
  };
}
