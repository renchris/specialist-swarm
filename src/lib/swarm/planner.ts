import { anthropic } from "../ai/provider";
import { generateObject, streamText, Output } from "ai";
import { PlannerPlanSchema, PlannerAgentSchema, type PlannerPlan, type PlannerAgent, type SwarmDocument } from "./types";
import { SWARM_TEMPLATES, inferTemplate, type TemplateId } from "./templates";

const PLANNER_MODEL = process.env.ANTHROPIC_PLANNER_MODEL ?? "claude-sonnet-4-6";

interface PlanSwarmOpts {
  goal: string;
  dataRoom: SwarmDocument[];
  dimensions?: string[];
  template?: TemplateId;
}

/** Build the shared system + prompt strings used by both the batch and streaming planners. */
function buildPrompts(opts: PlanSwarmOpts): { system: string; prompt: string } {
  const manifest = opts.dataRoom
    .map((d) => `- [${d.id}] (${d.kind}) ${d.title} — ${d.content.slice(0, 220).replace(/\s+/g, " ").trim()}…`)
    .join("\n");

  const dimensionsBlock = opts.dimensions?.length
    ? `\n\nUser-specified focus dimensions (treat each as a candidate subagent unless redundant):\n${opts.dimensions.map((d) => `- ${d}`).join("\n")}`
    : "";

  const tpl = SWARM_TEMPLATES[opts.template ?? inferTemplate(opts.goal)];
  const rosterBlock = tpl.candidateRoster.length
    ? `Candidate specialist domains for ${tpl.displayName} (use as a starting menu, NOT a checklist):\n${tpl.candidateRoster.map((r) => `- ${r}`).join("\n")}`
    : `No preset roster — derive 3-7 specialists bottom-up from the data-room manifest alone.`;

  const system = `You are the Planner of a Specialist Swarm for synthesis-heavy tasks (technical due diligence, market analysis, audits).

Your job: decompose the user's goal into a small, orthogonal set of domain-specialist subagents (3-7 of them). Each subagent will run independently with access to the SAME shared data room.

Discipline:
- Each agent owns ONE crisp domain. No overlap. No "general analyst" agents.
- Every agent must be answerable from the data room — drop unsupported candidates; add a specialist if the data room shows a strong signal not listed.
- Output STRICTLY matches the schema.

${rosterBlock}`;

  const prompt = `User goal:
"""
${opts.goal}
"""

Shared data room manifest (${opts.dataRoom.length} documents):
${manifest}${dimensionsBlock}

Compose the plan now. 3-7 agents, each with a sharp objective and 2-5 focus questions grounded in what's actually in the data room.`;

  return { system, prompt };
}

export async function planSwarm(opts: PlanSwarmOpts): Promise<PlannerPlan> {
  const { system, prompt } = buildPrompts(opts);
  const { object } = await generateObject({
    model: anthropic(PLANNER_MODEL),
    schema: PlannerPlanSchema,
    system,
    prompt,
  });
  return object;
}

/**
 * Streaming planner: emits each specialist as soon as it is fully parsed, then
 * returns the assembled plan. `onAgent` fires once per complete, schema-valid agent.
 */
export async function planSwarmStream(
  opts: PlanSwarmOpts,
  onAgent: (agent: PlannerAgent, index: number) => void,
): Promise<PlannerPlan> {
  const { system, prompt } = buildPrompts(opts);
  const { elementStream } = streamText({
    model: anthropic(PLANNER_MODEL),
    output: Output.array({ element: PlannerAgentSchema }),
    system,
    prompt,
  });
  const agents: PlannerAgent[] = [];
  for await (const agent of elementStream) {
    onAgent(agent, agents.length);
    agents.push(agent);
  }
  return PlannerPlanSchema.parse({
    restatement: opts.goal,
    approach: `Swarm of ${agents.length} specialists.`,
    agents,
  });
}
