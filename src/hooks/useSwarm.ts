'use client';

import { useCallback, useReducer } from "react";
import type {
  AgentReport,
  Artifact,
  Finding,
  PlannerAgent,
  PlannerPlan,
  Synthesis,
  SwarmDocument,
  SwarmEvent,
  TraceStep,
} from "@/lib/swarm/types";

export type AgentStatus = "pending" | "running" | "done" | "error";

export interface AgentState {
  agent: PlannerAgent;
  status: AgentStatus;
  text: string;
  traceSteps: TraceStep[];
  findings: Finding[];
  artifacts: Artifact[];
  report: AgentReport | null;
  error: string | null;
}

export interface SwarmState {
  status: "idle" | "running" | "done" | "error";
  sessionId: string | null;
  goal: string;
  plannerThinking: string;
  plan: PlannerPlan | null;
  agents: Record<string, AgentState>;
  agentOrder: string[];
  synthesis: Synthesis | null;
  synthesisText: string;
  globalError: string | null;
}

const INITIAL: SwarmState = {
  status: "idle",
  sessionId: null,
  goal: "",
  plannerThinking: "",
  plan: null,
  agents: {},
  agentOrder: [],
  synthesis: null,
  synthesisText: "",
  globalError: null,
};

type Action =
  | { kind: "reset" }
  | { kind: "start"; goal: string }
  | { kind: "event"; evt: SwarmEvent }
  | { kind: "transport_error"; error: string };

function emptyAgentState(agent: PlannerAgent, status: AgentStatus): AgentState {
  return {
    agent,
    status,
    text: "",
    traceSteps: [],
    findings: [],
    artifacts: [],
    report: null,
    error: null,
  };
}

function reducer(state: SwarmState, action: Action): SwarmState {
  if (action.kind === "reset") return INITIAL;
  if (action.kind === "start") {
    return { ...INITIAL, status: "running", goal: action.goal };
  }
  if (action.kind === "transport_error") {
    return { ...state, status: "error", globalError: action.error };
  }

  const evt = action.evt;
  switch (evt.type) {
    case "session":
      return { ...state, sessionId: evt.sessionId, goal: evt.goal };
    case "planner.thinking":
      return { ...state, plannerThinking: state.plannerThinking + evt.text };
    case "planner.plan": {
      const agents: Record<string, AgentState> = {};
      const order: string[] = [];
      for (const a of evt.plan.agents) {
        agents[a.id] = emptyAgentState(a, "pending");
        order.push(a.id);
      }
      return { ...state, plan: evt.plan, agents, agentOrder: order };
    }
    case "agent.start": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: { ...state.agents, [evt.agentId]: { ...a, status: "running" } },
      };
    }
    case "agent.text": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: {
          ...state.agents,
          [evt.agentId]: { ...a, text: a.text + evt.delta },
        },
      };
    }
    case "agent.tool_call":
    case "agent.tool_result": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: {
          ...state.agents,
          [evt.agentId]: { ...a, traceSteps: [...a.traceSteps, evt.step] },
        },
      };
    }
    case "agent.finding": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: {
          ...state.agents,
          [evt.agentId]: {
            ...a,
            traceSteps: [...a.traceSteps, evt.step],
            findings: [...a.findings, evt.finding],
          },
        },
      };
    }
    case "agent.artifact": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: {
          ...state.agents,
          [evt.agentId]: {
            ...a,
            traceSteps: [...a.traceSteps, evt.step],
            artifacts: [...a.artifacts, evt.artifact],
          },
        },
      };
    }
    case "agent.report": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: {
          ...state.agents,
          [evt.agentId]: { ...a, report: evt.report, status: "done" },
        },
      };
    }
    case "agent.error": {
      const a = state.agents[evt.agentId];
      if (!a) return state;
      return {
        ...state,
        agents: {
          ...state.agents,
          [evt.agentId]: { ...a, status: "error", error: evt.error },
        },
      };
    }
    case "synthesis.start":
      return state;
    case "synthesis.text":
      return { ...state, synthesisText: state.synthesisText + evt.delta };
    case "synthesis.complete":
      return { ...state, synthesis: evt.synthesis };
    case "done":
      return { ...state, status: "done" };
    case "error":
      return { ...state, status: "error", globalError: evt.error };
    default:
      return state;
  }
}

function parseSseBlock(block: string): SwarmEvent | null {
  // block has lines: "event: <type>", "data: <json>"
  let dataLine: string | null = null;
  for (const raw of block.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("data:")) {
      dataLine = line.slice(5).trim();
    }
  }
  if (!dataLine) return null;
  try {
    return JSON.parse(dataLine) as SwarmEvent;
  } catch {
    return null;
  }
}

export interface UseSwarmRunInput {
  goal: string;
  dimensions?: string[];
  dataRoom?: SwarmDocument[];
}

export function useSwarm(): {
  state: SwarmState;
  run: (input: UseSwarmRunInput) => Promise<void>;
  reset: () => void;
} {
  const [state, dispatch] = useReducer(reducer, INITIAL);

  const run = useCallback(async (input: UseSwarmRunInput) => {
    dispatch({ kind: "start", goal: input.goal });
    let response: Response;
    try {
      response = await fetch("/api/swarm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
    } catch (err) {
      dispatch({
        kind: "transport_error",
        error: err instanceof Error ? err.message : String(err),
      });
      return;
    }
    if (!response.ok || !response.body) {
      dispatch({
        kind: "transport_error",
        error: `swarm route ${response.status} ${response.statusText}`,
      });
      return;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";
      for (const block of blocks) {
        if (!block.trim()) continue;
        const evt = parseSseBlock(block);
        if (evt) dispatch({ kind: "event", evt });
      }
    }
    if (buffer.trim()) {
      const evt = parseSseBlock(buffer);
      if (evt) dispatch({ kind: "event", evt });
    }
  }, []);

  const reset = useCallback(() => dispatch({ kind: "reset" }), []);

  return { state, run, reset };
}
