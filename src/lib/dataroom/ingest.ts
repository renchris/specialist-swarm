import { nanoid } from "nanoid"; // already a dep
import type { SwarmDocument } from "../swarm/types";

export function docFromPaste(title: string, content: string): SwarmDocument {
  return { id: `paste-${nanoid(6)}`, title: title.trim() || "Pasted note", kind: "doc", content };
}

/** Fetch a public URL as clean markdown via Jina Reader (r.jina.ai). Server-side only. */
export async function docFromUrl(url: string): Promise<SwarmDocument> {
  const res = await fetch(`https://r.jina.ai/${url}`, { headers: { "x-respond-with": "markdown" } });
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const content = await res.text();
  return {
    id: `url-${nanoid(6)}`,
    title: url.replace(/^https?:\/\//, "").slice(0, 60),
    kind: "doc",
    content,
    source: url,
  };
}
