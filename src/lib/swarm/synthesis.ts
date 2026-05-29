import { anthropic } from "../ai/provider";
import { generateObject } from "ai";
import { SynthesisSchema, type AgentReport, type PlannerAgent, type Synthesis } from "./types";

const SYNTH_MODEL = process.env.ANTHROPIC_SYNTH_MODEL ?? "claude-opus-4-7";

export async function synthesize(opts: {
  goal: string;
  agents: PlannerAgent[];
  reports: Record<string, AgentReport>;
  failedAgents?: string[];
}): Promise<Synthesis> {
  const { goal, agents, reports, failedAgents } = opts;

  const blocks = agents
    .map((a) => {
      const r = reports[a.id];
      if (!r) return `## ${a.name} (no report)`;
      return `## ${a.name} (${a.id})
Executive summary: ${r.executiveSummary}

Findings:
${r.findings.map((f, i) => `  ${i + 1}. [${f.category}${f.severity ? "/" + f.severity : ""}] ${f.claim} — evidence: ${f.evidence}`).join("\n")}

Slide bullets:
${r.slideBullets.map((b) => `  • ${b}`).join("\n")}`;
    })
    .join("\n\n");

  const system = `You are the Planner of a Specialist Swarm doing final synthesis.

You see every subagent's work. Produce an integrated deck (4-12 slides) that the user can paste directly into a deliverable. Each slide cites which subagents informed it.

Discipline:
- Slide 1 is always "Executive Summary" with the headline verdict and 4-6 bullets.
- Subsequent slides map to subagent domains. One slide per domain, in priority order (risks first).
- A final "Recommendation" slide states the go/no-go and conditions.
- topRisks and topStrengths are the 3-7 most important across all agents — sharp, one-liners.
- goRecommendation reflects evidence weight, not optimism.`;

  const failedNote =
    failedAgents && failedAgents.length > 0
      ? `\n\nNote: these agents returned no findings (exclude from the deck or flag as gaps): ${failedAgents.join(", ")}.`
      : "";

  const prompt = `User goal:
"""
${goal}
"""

Subagent reports:

${blocks}

Now produce the final synthesis.${failedNote}`;

  const { object } = await generateObject({
    model: anthropic(SYNTH_MODEL),
    schema: SynthesisSchema,
    system,
    prompt,
  });
  return object;
}
