import { anthropic } from "@ai-sdk/anthropic";
import { generateObject } from "ai";
import { PlannerPlanSchema, type PlannerPlan, type SwarmDocument } from "./types";

const PLANNER_MODEL = process.env.ANTHROPIC_PLANNER_MODEL ?? "claude-sonnet-4-6";

export async function planSwarm(opts: {
  goal: string;
  dataRoom: SwarmDocument[];
  dimensions?: string[];
}): Promise<PlannerPlan> {
  const manifest = opts.dataRoom
    .map((d) => `- [${d.id}] (${d.kind}) ${d.title} — ${d.content.slice(0, 220).replace(/\s+/g, " ").trim()}…`)
    .join("\n");

  const dimensionsBlock = opts.dimensions?.length
    ? `\n\nUser-specified focus dimensions (treat each as a candidate subagent unless redundant):\n${opts.dimensions.map((d) => `- ${d}`).join("\n")}`
    : "";

  const system = `You are the Planner of a Specialist Swarm for synthesis-heavy tasks (technical due diligence, market analysis, audits).

Your job: decompose the user's goal into a small, orthogonal set of domain-specialist subagents (3-7 of them). Each subagent will run independently with access to the SAME shared data room.

Discipline:
- Each agent owns ONE crisp domain. No overlap. No "general analyst" agents.
- Every agent must be answerable from the data room provided (do not invent dimensions with no evidence to back them).
- For technical due diligence, default candidates are: Inventory & Stack, Logical Architecture, Data & Storage, Security & Compliance, Scalability & Performance, Operations & Reliability, Cost & Commercials, Team & Process — but only include ones the data room actually supports.
- Output STRICTLY matches the schema.`;

  const prompt = `User goal:
"""
${opts.goal}
"""

Shared data room manifest (${opts.dataRoom.length} documents):
${manifest}${dimensionsBlock}

Compose the plan now. 3-7 agents, each with a sharp objective and 2-5 focus questions grounded in what's actually in the data room.`;

  const { object } = await generateObject({
    model: anthropic(PLANNER_MODEL),
    schema: PlannerPlanSchema,
    system,
    prompt,
  });
  return object;
}
