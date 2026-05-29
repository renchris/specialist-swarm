import { planSwarm } from "@/lib/swarm/planner";
import { HELIOS_LABS_DATAROOM } from "@/lib/dataroom/sample";
import type { SwarmDocument } from "@/lib/swarm/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<Response> {
  let body: { goal?: string; dimensions?: string[]; dataRoom?: SwarmDocument[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.goal || typeof body.goal !== "string") {
    return Response.json({ error: "Missing required field: goal" }, { status: 400 });
  }
  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY ?? process.env.ANTHROPIC_HACKATHON_API_KEY);
  if (!hasKey) {
    return Response.json({ error: "ANTHROPIC_API_KEY (or ANTHROPIC_HACKATHON_API_KEY) not set." }, { status: 500 });
  }
  try {
    const plan = await planSwarm({
      goal: body.goal,
      dataRoom: body.dataRoom ?? HELIOS_LABS_DATAROOM,
      dimensions: body.dimensions,
    });
    return Response.json({ plan });
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 500 });
  }
}
