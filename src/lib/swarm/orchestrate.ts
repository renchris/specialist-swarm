import { shortId } from "@/lib/utils";
import { planSwarm, planSwarmStream } from "./planner";
import { runSubagent } from "./subagent";
import { synthesize } from "./synthesis";
import type {
  AgentReport,
  PlannerAgent,
  PlannerPlan,
  SwarmDocument,
  SwarmEvent,
  TraceStep,
} from "./types";

const CONCURRENCY = Number(process.env.SWARM_CONCURRENCY ?? "5"); // OTPM-bound; 3 for Tier 1

async function* withConcurrency<T>(tasks: (() => Promise<T>)[], limit: number): AsyncGenerator<T> {
  let active = 0,
    idx = 0;
  const pending: Promise<T>[] = [];
  const start = () => {
    while (active < limit && idx < tasks.length) {
      active++;
      const p = tasks[idx++]().finally(() => {
        active--;
        start();
      });
      pending.push(p);
    }
  };
  start();
  for (const p of pending) yield await p; // each task catches internally → never rejects
}

export async function* orchestrateSwarm(opts: {
  goal: string;
  dimensions?: string[];
  dataRoom: SwarmDocument[];
  plan?: PlannerPlan;
}): AsyncGenerator<SwarmEvent> {
  const sessionId = shortId("sess");
  yield { type: "session", sessionId, goal: opts.goal };

  // Phase 1: planner (skip when a preset plan is supplied via HITL review)
  let plan: PlannerPlan;
  if (opts.plan) {
    plan = opts.plan;
  } else {
    yield { type: "planner.thinking", text: "Decomposing your goal into orthogonal domain subagents…" };
    // Stream the roster: emit each specialist as the planner produces it (live reveal),
    // then lock the full plan. Producer (planSwarmStream) runs concurrently; this generator
    // drains proposed agents and yields planner.agent_proposed as they arrive.
    const proposed: PlannerAgent[] = [];
    let wake: (() => void) | null = null;
    const bump = () => {
      const w = wake;
      wake = null;
      w?.();
    };
    let planningDone = false;
    let planErr: Error | null = null;
    let streamedPlan: PlannerPlan | null = null;
    void planSwarmStream(
      { goal: opts.goal, dataRoom: opts.dataRoom, dimensions: opts.dimensions },
      (agent) => {
        proposed.push(agent);
        bump();
      },
    )
      .then((p) => {
        streamedPlan = p;
      })
      .catch((e) => {
        planErr = e as Error;
      })
      .finally(() => {
        planningDone = true;
        bump();
      });

    let emitted = 0;
    while (true) {
      while (emitted < proposed.length) {
        yield { type: "planner.agent_proposed", agent: proposed[emitted], index: emitted, totalHint: proposed.length };
        emitted++;
      }
      if (planningDone) break;
      await new Promise<void>((r) => {
        wake = r;
        setTimeout(r, 150);
      });
    }
    if (planErr || !streamedPlan) {
      yield { type: "error", error: `Planner failed: ${(planErr as Error | null)?.message ?? "no plan produced"}` };
      return;
    }
    plan = streamedPlan;
  }
  yield { type: "planner.plan", plan };

  // Phase 2: parallel subagents — but yield events as they come
  type SubResult = { agentId: string; report?: AgentReport; error?: string };

  const queues = new Map<string, SwarmEvent[]>();
  const waiters = new Map<string, () => void>();

  function push(agentId: string, evt: SwarmEvent) {
    const q = queues.get(agentId) ?? [];
    q.push(evt);
    queues.set(agentId, q);
    const w = waiters.get(agentId);
    if (w) {
      waiters.delete(agentId);
      w();
    }
  }

  const tasks = plan.agents.map((agent: PlannerAgent) => async (): Promise<SubResult> => {
    let toolCalls = 0,
      findingsSeen = 0;
    push(agent.id, { type: "agent.start", agentId: agent.id });
    try {
      const report = await runSubagent({
        goal: opts.goal,
        agent,
        dataRoom: opts.dataRoom,
        cb: {
          onText: (delta) => push(agent.id, { type: "agent.text", agentId: agent.id, delta }),
          onToolCall: ({ name, input }) => {
            const step: TraceStep = {
              id: shortId("tr"),
              ts: Date.now(),
              kind: "tool_call",
              label: name,
              detail: JSON.stringify(input).slice(0, 400),
              meta: { name, input },
            };
            push(agent.id, { type: "agent.tool_call", agentId: agent.id, step });
            toolCalls++;
            push(agent.id, {
              type: "agent.progress",
              agentId: agent.id,
              toolCallCount: toolCalls,
              findingCount: findingsSeen,
              heartbeatTs: Date.now(),
            });
          },
          onToolResult: ({ name, output }) => {
            const step: TraceStep = {
              id: shortId("tr"),
              ts: Date.now(),
              kind: "tool_result",
              label: `${name} → ok`,
              detail: JSON.stringify(output).slice(0, 400),
              meta: { name, output },
            };
            push(agent.id, { type: "agent.tool_result", agentId: agent.id, step });
          },
          onFinding: (finding) => {
            findingsSeen++;
            const step: TraceStep = {
              id: shortId("tr"),
              ts: Date.now(),
              kind: "finding",
              label: `${finding.category}${finding.severity ? "/" + finding.severity : ""}`,
              detail: finding.claim,
              meta: { finding },
            };
            push(agent.id, { type: "agent.finding", agentId: agent.id, finding, step });
          },
          onArtifact: (artifact) => {
            const step: TraceStep = {
              id: shortId("tr"),
              ts: Date.now(),
              kind: "artifact",
              label: `${artifact.kind}: ${artifact.title}`,
              meta: { artifact },
            };
            push(agent.id, { type: "agent.artifact", agentId: agent.id, artifact, step });
          },
        },
      });
      push(agent.id, { type: "agent.report", agentId: agent.id, report });
      return { agentId: agent.id, report };
    } catch (err) {
      const msg = (err as Error).message;
      push(agent.id, { type: "agent.error", agentId: agent.id, error: msg });
      return { agentId: agent.id, error: msg };
    } finally {
      // signal end-of-stream for this agent
      push(agent.id, { type: "agent.done", agentId: agent.id });
    }
  });

  // Drive the agent tasks through the bounded-concurrency pool while the
  // round-robin drain below interleaves their events. Each task catches
  // internally, so the pool never rejects; results are collected for synthesis.
  const results: SubResult[] = [];
  const poolDone = (async () => {
    for await (const r of withConcurrency(tasks, CONCURRENCY)) results.push(r);
  })();

  // Round-robin drain across agents to interleave events
  const liveAgents = new Set(plan.agents.map((a) => a.id));
  while (liveAgents.size > 0) {
    let progressed = false;
    for (const id of Array.from(liveAgents)) {
      const q = queues.get(id);
      if (q && q.length > 0) {
        const evt = q.shift()!;
        if (evt.type === "agent.done") {
          yield evt;
          liveAgents.delete(id);
        } else {
          yield evt;
        }
        progressed = true;
      }
    }
    if (!progressed) {
      // wait for any waker
      const waitFor = Array.from(liveAgents).map(
        (id) =>
          new Promise<void>((resolve) => {
            const q = queues.get(id);
            if (q && q.length > 0) return resolve();
            waiters.set(id, resolve);
          }),
      );
      await Promise.race([Promise.race(waitFor), new Promise((r) => setTimeout(r, 200))]);
    }
  }

  await poolDone;
  const reports: Record<string, AgentReport> = {};
  for (const r of results) if (r.report) reports[r.agentId] = r.report;
  const failedAgents = results.filter((r) => r.error).map((r) => r.agentId);

  // Phase 3: synthesis
  yield { type: "synthesis.start" };
  try {
    const synthesis = await synthesize({ goal: opts.goal, agents: plan.agents, reports, failedAgents });
    yield { type: "synthesis.complete", synthesis };
  } catch (err) {
    yield { type: "error", error: `Synthesis failed: ${(err as Error).message}` };
  }

  yield { type: "done" };
}
