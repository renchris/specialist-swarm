import { tool } from "ai";
import { z } from "zod";
import type { SwarmDocument } from "./types";

export type ToolEvent = {
  kind: "tool_call" | "tool_result" | "finding" | "artifact";
  name: string;
  input?: unknown;
  output?: unknown;
};

export function buildAgentTools(opts: {
  dataRoom: SwarmDocument[];
  onEvent: (evt: ToolEvent) => void;
  onFinding: (f: {
    category: "strength" | "risk" | "gap" | "open_question" | "observation";
    claim: string;
    evidence: string;
    sourceDocId?: string;
    severity?: "low" | "medium" | "high" | "critical";
  }) => void;
  onArtifact: (a: {
    kind: "table" | "diagram_mermaid" | "list" | "summary" | "snippet";
    title: string;
    content: string;
  }) => void;
}) {
  const { dataRoom, onEvent, onFinding, onArtifact } = opts;

  const listDocuments = tool({
    description:
      "List every document in the shared data room. Returns id, title, and kind. Call this first to understand what's available before searching.",
    inputSchema: z.object({}),
    execute: async () => {
      onEvent({ kind: "tool_call", name: "listDocuments", input: {} });
      const out = dataRoom.map((d) => ({ id: d.id, title: d.title, kind: d.kind }));
      onEvent({ kind: "tool_result", name: "listDocuments", output: { count: out.length } });
      return out;
    },
  });

  const searchDataRoom = tool({
    description:
      "Full-text search across the entire data room. Returns matching snippets with the source document id and a 200-character context window. Use specific terms (services, components, KPIs, risk keywords).",
    inputSchema: z.object({
      query: z.string().describe("Search keyword or short phrase"),
      maxResults: z.number().int().min(1).max(20).default(8),
    }),
    execute: async ({ query, maxResults }) => {
      onEvent({ kind: "tool_call", name: "searchDataRoom", input: { query, maxResults } });
      const q = query.toLowerCase();
      const hits: { docId: string; title: string; snippet: string; position: number }[] = [];
      for (const doc of dataRoom) {
        const text = doc.content;
        const lower = text.toLowerCase();
        let from = 0;
        while (hits.length < maxResults) {
          const idx = lower.indexOf(q, from);
          if (idx === -1) break;
          const start = Math.max(0, idx - 80);
          const end = Math.min(text.length, idx + q.length + 160);
          hits.push({
            docId: doc.id,
            title: doc.title,
            snippet: (start > 0 ? "…" : "") + text.slice(start, end).replace(/\s+/g, " ").trim() + (end < text.length ? "…" : ""),
            position: idx,
          });
          from = idx + q.length;
          if (hits.length >= maxResults) break;
        }
        if (hits.length >= maxResults) break;
      }
      onEvent({ kind: "tool_result", name: "searchDataRoom", output: { matches: hits.length } });
      return { query, hits };
    },
  });

  const readDocument = tool({
    description:
      "Read the full text of one document. Returns the document title, kind, and full content. Prefer searchDataRoom for keyword discovery; use this when you need the complete context of a specific doc you've identified.",
    inputSchema: z.object({
      docId: z.string().describe("The document id from listDocuments or searchDataRoom"),
    }),
    execute: async ({ docId }) => {
      onEvent({ kind: "tool_call", name: "readDocument", input: { docId } });
      const doc = dataRoom.find((d) => d.id === docId);
      if (!doc) {
        onEvent({ kind: "tool_result", name: "readDocument", output: { found: false } });
        return { error: `No document with id '${docId}'. Call listDocuments to see available ids.` };
      }
      onEvent({ kind: "tool_result", name: "readDocument", output: { found: true, length: doc.content.length } });
      return { id: doc.id, title: doc.title, kind: doc.kind, content: doc.content };
    },
  });

  const recordFinding = tool({
    description:
      "Record a structured finding for this domain. Use sparingly — only for substantive claims grounded in evidence from the data room. Every claim MUST cite a direct quote or specific reference.",
    inputSchema: z.object({
      category: z.enum(["strength", "risk", "gap", "open_question", "observation"]),
      claim: z.string().describe("One sentence statement of the finding"),
      evidence: z.string().describe("Direct quote or specific reference from a document"),
      sourceDocId: z.string().optional(),
      severity: z.enum(["low", "medium", "high", "critical"]).optional(),
    }),
    execute: async (input) => {
      onEvent({ kind: "finding", name: "recordFinding", input });
      onFinding(input);
      return { ok: true };
    },
  });

  const recordArtifact = tool({
    description:
      "Record a slide-ready artifact (a table in markdown, a mermaid diagram, a list, a summary block, or a code snippet). Produce these for content you'd paste directly onto a slide.",
    inputSchema: z.object({
      kind: z.enum(["table", "diagram_mermaid", "list", "summary", "snippet"]),
      title: z.string(),
      content: z.string().describe("Markdown content. For diagram_mermaid use mermaid syntax without the ``` fence."),
    }),
    execute: async (input) => {
      onEvent({ kind: "artifact", name: "recordArtifact", input });
      onArtifact(input);
      return { ok: true };
    },
  });

  return { listDocuments, searchDataRoom, readDocument, recordFinding, recordArtifact };
}
