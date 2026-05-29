import { orchestrateSwarm } from "@/lib/swarm/orchestrate";
import { HELIOS_LABS_DATAROOM } from "@/lib/dataroom/sample";
import type { PlannerPlan, SwarmDocument, SwarmEvent } from "@/lib/swarm/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface SwarmRequestBody {
  goal: string;
  dimensions?: string[];
  dataRoom?: SwarmDocument[];
  plan?: PlannerPlan;
}

function encodeEvent(encoder: TextEncoder, evt: SwarmEvent): Uint8Array {
  return encoder.encode(`event: ${evt.type}\ndata: ${JSON.stringify(evt)}\n\n`);
}

export async function POST(req: Request): Promise<Response> {
  let body: SwarmRequestBody;
  try {
    body = (await req.json()) as SwarmRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  if (!body.goal || typeof body.goal !== "string") {
    return new Response(JSON.stringify({ error: "Missing required field: goal" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const goal = body.goal;
  const dimensions = body.dimensions;
  const dataRoom = body.dataRoom ?? HELIOS_LABS_DATAROOM;
  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY ?? process.env.ANTHROPIC_HACKATHON_API_KEY);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (!hasKey) {
          controller.enqueue(
            encodeEvent(encoder, {
              type: "error",
              error: "ANTHROPIC_API_KEY (or ANTHROPIC_HACKATHON_API_KEY) not set. Add it to .env.local and restart the server.",
            }),
          );
          controller.close();
          return;
        }
        for await (const evt of orchestrateSwarm({ goal, dimensions, dataRoom, plan: body.plan })) {
          controller.enqueue(encodeEvent(encoder, evt));
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        controller.enqueue(encodeEvent(encoder, { type: "error", error: message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
