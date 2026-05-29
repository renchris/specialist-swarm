import { createAnthropic } from "@ai-sdk/anthropic";

/**
 * Central Anthropic provider for the swarm engine.
 *
 * Why this module exists: the engine (planner/subagent/synthesis) previously used
 * the default `anthropic` singleton from `@ai-sdk/anthropic`, which ONLY reads
 * `ANTHROPIC_API_KEY`. The hackathon key is exported as `ANTHROPIC_HACKATHON_API_KEY`,
 * so the singleton would throw `LoadAPIKeyError` at the first model call. Centralizing
 * here gives one place to resolve the key (and to add `baseURL`/headers later).
 *
 * Key resolution (first defined wins):
 *   1. ANTHROPIC_API_KEY            — standard name; what Vercel + .env.local.example use
 *   2. ANTHROPIC_HACKATHON_API_KEY  — the var exported in the hackathon shell
 * If neither is set, `apiKey` is undefined and the provider throws a clear
 * `LoadAPIKeyError` on first use (the /api/swarm route catches it and emits an
 * SSE `error` event rather than crashing).
 *
 * Endpoint: standard https://api.anthropic.com/v1 — verified that `sk-ant-api03-`
 * hackathon keys authenticate against it directly, so no `baseURL` override is needed.
 */
export const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY ?? process.env.ANTHROPIC_HACKATHON_API_KEY,
});
