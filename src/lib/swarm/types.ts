import { z } from "zod";

export const DocumentSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(["doc", "code", "diagram", "memo", "policy", "spreadsheet", "spec"]),
  source: z.string().optional(),
  content: z.string(),
});
export type SwarmDocument = z.infer<typeof DocumentSchema>;

export const PlannerAgentSchema = z.object({
  id: z.string().describe("kebab-case short identifier, e.g. 'inventory'"),
  name: z.string().describe("Title case display name, e.g. 'Inventory & Stack'"),
  domain: z.string().describe("One-line domain summary"),
  objective: z.string().describe("What this agent owns end-to-end"),
  focusQuestions: z.array(z.string()).min(2).max(6),
  deliverables: z.array(z.string()).min(1).max(4),
  slideHint: z.string().describe("Suggested slide title this agent should support"),
});
export type PlannerAgent = z.infer<typeof PlannerAgentSchema>;

export const PlannerPlanSchema = z.object({
  restatement: z.string().describe("One-paragraph restatement of the user's goal in your own words"),
  approach: z.string().describe("How the swarm will tackle this — 2-3 sentences"),
  agents: z.array(PlannerAgentSchema).min(3).max(8),
});
export type PlannerPlan = z.infer<typeof PlannerPlanSchema>;

export const FindingSchema = z.object({
  category: z.enum(["strength", "risk", "gap", "open_question", "observation"]),
  claim: z.string(),
  evidence: z.string().describe("Direct quote or specific reference from the data room"),
  sourceDocId: z.string().optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).optional(),
});
export type Finding = z.infer<typeof FindingSchema>;

export const ArtifactSchema = z.object({
  kind: z.enum(["table", "diagram_mermaid", "list", "summary", "snippet"]),
  title: z.string(),
  content: z.string(),
});
export type Artifact = z.infer<typeof ArtifactSchema>;

export const AgentReportSchema = z.object({
  executiveSummary: z.string().describe("3-5 sentence verdict for this domain"),
  findings: z.array(FindingSchema).min(3),
  artifacts: z.array(ArtifactSchema).min(1),
  slideBullets: z.array(z.string()).min(3).max(8).describe("Ready-to-paste slide bullets"),
  openItems: z.array(z.string()).optional(),
});
export type AgentReport = z.infer<typeof AgentReportSchema>;

export const SlideSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  bullets: z.array(z.string()).min(2).max(8),
  speakerNotes: z.string().optional(),
  sourceAgentIds: z.array(z.string()).default([]),
});
export type Slide = z.infer<typeof SlideSchema>;

export const SynthesisSchema = z.object({
  headline: z.string().describe("One-sentence overall verdict"),
  goRecommendation: z.enum(["proceed", "proceed_with_conditions", "deeper_diligence", "pass"]),
  topRisks: z.array(z.string()).min(3).max(7),
  topStrengths: z.array(z.string()).min(3).max(7),
  slides: z.array(SlideSchema).min(4).max(12),
});
export type Synthesis = z.infer<typeof SynthesisSchema>;

export type TraceStep = {
  id: string;
  ts: number;
  kind: "thought" | "tool_call" | "tool_result" | "finding" | "artifact" | "report";
  label: string;
  detail?: string;
  meta?: Record<string, unknown>;
};

export type SwarmEvent =
  | { type: "session"; sessionId: string; goal: string }
  | { type: "planner.thinking"; text: string }
  | { type: "planner.plan"; plan: PlannerPlan }
  | { type: "agent.start"; agentId: string }
  | { type: "agent.text"; agentId: string; delta: string }
  | { type: "agent.tool_call"; agentId: string; step: TraceStep }
  | { type: "agent.tool_result"; agentId: string; step: TraceStep }
  | { type: "agent.finding"; agentId: string; finding: Finding; step: TraceStep }
  | { type: "agent.artifact"; agentId: string; artifact: Artifact; step: TraceStep }
  | { type: "agent.report"; agentId: string; report: AgentReport }
  | { type: "agent.error"; agentId: string; error: string }
  | { type: "synthesis.start" }
  | { type: "synthesis.text"; delta: string }
  | { type: "synthesis.complete"; synthesis: Synthesis }
  | { type: "done" }
  | { type: "error"; error: string };
