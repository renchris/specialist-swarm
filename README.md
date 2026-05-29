# Specialist Swarm

A planner-orchestrated **synthetic swarm** for synthesis-heavy work like technical due diligence — give it a goal and a data room, get back slide-ready deliverables with full agent traceability.

Built for the agent-build hackathon. Spec: [github.com/rosscrooke/specialist-swarm](https://github.com/rosscrooke/specialist-swarm).

![Landing page — Synthetic swarm for technical due diligence](./public/screenshots/00-landing.png)

---

## What it does

1. You write a goal ("TDD this company across these 5 dimensions, prep me slides") and point it at a data room.
2. A **Planner Agent** decomposes the goal into 3–7 orthogonal **domain subagents** (Inventory, Architecture, Security, Scalability, Operations, …) — one per dimension the data room can actually support.
3. Each subagent runs **in parallel**, pulls evidence from the shared data room via tools (`listDocuments`, `searchDataRoom`, `readDocument`), and records structured **findings** and **artifacts** (tables, diagrams, snippets).
4. A final **synthesis pass** integrates every subagent's work into a slide outline with a go/no-go recommendation.
5. You see all of it live: a **tab per subagent** on the left rail, a streaming canvas + trace log + findings + artifacts per tab, and a final **Synthesis** tab with the deck.

Every tool call, every finding, every artifact is timestamped and inspectable — full end-to-end **traceability**: see exactly which document a subagent read and which claim it made off it.

![Live swarm — agent tabs on the left, streaming canvas + trace log on the right](./public/screenshots/03-swarm-running.png)

---

## Stack

- **Next.js 16** App Router + **React 19.2** + **TypeScript 5.7**
- **AI SDK v6** (`ai`, `@ai-sdk/anthropic`, `@ai-sdk/react`) — `streamText` with tool use, `generateObject` with Zod schemas, multi-step `stopWhen(stepCountIs(...))`
- **AI Elements** — `Conversation`, `Message`, `PromptInput`, `Reasoning`, `Tool`, `CodeBlock`, `Task`, `Sources`, `Suggestion`
- **Tailwind v4** + **shadcn/ui** primitives (zinc neutrals, emerald accent — per [uidotsh](https://elements.ai-sdk.dev) design rules)
- **Streamdown** for incremental markdown + mermaid rendering

---

## Run locally

```bash
git clone https://github.com/renchris/agent-build-hackathon
cd agent-build-hackathon
npm install
cp .env.local.example .env.local   # then add your ANTHROPIC_API_KEY
npm run dev
```

Open <http://localhost:3000/run>, click **Use sample goal**, then **Run**.

The bundled demo data room is a fictional Series B AI-infra startup, **Helios Labs**, with 7 documents (inventory, architecture, data, security, scalability, ops, commercials). The planner will produce ~5 subagents and a slide outline in ~60–120 seconds.

### Environment

| Var | Required | Notes |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes* | Used by `@ai-sdk/anthropic` for Planner + Subagents + Synthesis. *Or set `ANTHROPIC_HACKATHON_API_KEY` — the central provider in `src/lib/ai/provider.ts` checks both. |
| `ANTHROPIC_PLANNER_MODEL` | no | Default `claude-sonnet-4-6` |
| `ANTHROPIC_AGENT_MODEL` | no | Default `claude-sonnet-4-6` |
| `ANTHROPIC_SYNTH_MODEL` | no | Default `claude-opus-4-7` |

---

## Demo walkthrough — produce a Series B IC deck in ~90 seconds

Six steps take you from a blank goal box to a go/no-go slide outline backed by traceable evidence. Each step proves a different layer of the pipeline is live (planner → swarm → synthesis), so you can verify the system end-to-end without leaving the UI.

### 1. Boot the dev server to expose the runner at `http://localhost:3001/run`.

```bash
PATH="./.bin:$PATH" PORT=3001 npm run dev   # node 22 via bundled .bin/, port 3001 to avoid collisions
```
*Proves:* Next.js shell + `/api/swarm` route compile clean; landing at `/` and runner at `/run` return 200.

### 2. Click **Use sample goal** to load the Series B TDD prompt over the 7-doc Helios Labs corpus.

Goal text comes from `SAMPLE_GOAL` (`src/lib/dataroom/sample-goal.ts`); the seven docs (Inventory, Architecture, Data, Security, Scalability, Ops, Cost) come from `HELIOS_LABS_DATAROOM` (`src/lib/dataroom/sample.ts`).
*Proves:* the bundled fixture data loads — the only placeholder layer in the demo.

### 3. Press **Run** to fire the SSE swarm; the Planner streams its decomposition in ~3–5 seconds and spawns 3–7 subagent tabs on the left rail.

Under the hood: `POST /api/swarm` → `orchestrateSwarm()` → Phase 1 `generateObject(PlannerPlanSchema)` against `claude-sonnet-4-6` → SSE events `session` → `planner.thinking` → `planner.plan`.
*Proves:* the live Anthropic API is reasoning over the goal — tabs are derived, not hard-coded.

### 4. Click any subagent tab to inspect the streaming canvas, real tool calls, structured findings, and artifacts.

Each tab shows four views populated by Phase 2 `streamText` w/ `stopWhen(stepCountIs(14))`:
- **Canvas** — token-by-token reasoning from the agent.
- **Trace** — every `tool_call` / `tool_result` for `listDocuments`, `searchDataRoom`, `readDocument` (`src/lib/swarm/tools.ts`), timestamped.
- **Findings** — `recordFinding` outputs with severity (low / medium / high / critical) + the source doc citation.
- **Artifacts** — `recordArtifact` outputs: tables, mermaid diagrams, IC-style slide snippets.

*Proves:* every claim ladders back to a document the agent actually opened — full traceability.

![Trace log — every `tool_call`, `finding`, and `artifact` timestamped inline](./public/screenshots/04-subagent-findings.png)

### 5. Open the **Synthesis** tab (pinned at the rail bottom) to read the final IC slide deck with go/no-go, top risks, top strengths.

Phase 3 `generateObject(SynthesisSchema)` against `claude-opus-4-7` ingests every subagent's `AgentReport` and emits `synthesis.start` → `synthesis.text` → `synthesis.complete`.
*Proves:* a higher-tier model integrates the swarm's output into a single slide-ready artifact.

### 6. Swap `HELIOS_LABS_DATAROOM` in `src/lib/dataroom/sample.ts` for your own `SwarmDocument[]` to reuse the pipeline on a different corpus.

The schemas in `src/lib/swarm/types.ts` are generic over findings + artifacts + slide bullets — not TDD-specific.
*Proves:* the swarm is a reusable synthesis engine, not a bespoke TDD app.

---

## Architecture

```mermaid
flowchart TB
    User([User])

    subgraph Client["Browser · /run"]
        Goal[GoalInput]
        Tabs["AgentTabs<br/>Canvas · Trace · Findings · Artifacts"]
        Deck[SynthesisPanel]
    end

    subgraph Server["Next.js Route Handler · /api/swarm (SSE)"]
        Planner{{"Phase 1 · Planner<br/>generateObject(PlannerPlanSchema)"}}

        subgraph Subagents["Phase 2 · Parallel Subagents (3–7) · streamText + tools + stopWhen(14)"]
            direction LR
            Sub1[Inventory]
            Sub2[Architecture]
            Sub3[Security]
            SubN["…"]
        end

        Synth{{"Phase 3 · Synthesis<br/>generateObject(SynthesisSchema)"}}
    end

    DataRoom[("Data Room<br/>documents")]

    User --> Goal
    Goal -->|POST goal + dataroom| Planner
    Planner -->|spawns plan| Subagents
    Subagents -. listDocuments · searchDataRoom · readDocument .-> DataRoom
    Subagents -->|AgentReport per agent| Synth
    Synth -->|headline + go/no-go + slide deck| Deck
    Subagents -. SSE: text · tool · finding · artifact .-> Tabs
    Synth -. SSE: text · complete .-> Deck
```

**Read it as three flows in one graph**: **user flow** runs top → bottom (Goal → Deck); **swarm flow** is the Planner → fan-out → Synthesis spine on the server side; **data flow** is the dashed arrows — subagents pull from the Data Room via tools, and the entire UI hydrates off the SSE event stream.

### Event protocol

The API streams a discriminated `SwarmEvent` union via SSE (`event: <type>\ndata: <json>\n\n`):

```
session · planner.thinking · planner.plan
agent.start · agent.text · agent.tool_call · agent.tool_result
agent.finding · agent.artifact · agent.report · agent.error
synthesis.start · synthesis.text · synthesis.complete · done · error
```

Every tool call and finding carries a `TraceStep` with `{ id, ts, kind, label, detail }` — that's what the TraceLog renders.

---

## Reusing the swarm for other tasks

The system isn't specific to TDD. Replace `HELIOS_LABS_DATAROOM` and `SAMPLE_GOAL` in `src/lib/dataroom/` with your own corpus and prompt — the Planner will decompose into whatever dimensions the data supports. The schemas in `src/lib/swarm/types.ts` are generic over the "findings + artifacts + slide bullets" pattern, not technical due diligence specifically.

---

## License

MIT. Built in a hackathon. Not production-grade — see code comments for known limitations (single retry on subagent failure, no auth, in-memory state, etc.).
