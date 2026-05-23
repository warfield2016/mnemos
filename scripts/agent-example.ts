/**
 * Standalone example: how an external AI agent recalls a user's Mnemos
 * memories and would inject them into a prompt.
 *
 * Usage:
 *   USER_ADDRESS=0xYOUR_ADDRESS bun run scripts/agent-example.ts
 *
 * No private key needed — recall is anonymous. Anyone with the user's
 * public address can read their Mnemos data (and that's the point: an
 * agent the user trusts gets the same data as the user's own UI).
 */

import { createPublicClient, http } from "@arkiv-network/sdk";
import { braga } from "@arkiv-network/sdk/chains";
import { eq, gte } from "@arkiv-network/sdk/query";
import type { Hex } from "viem";

const USER = process.env.USER_ADDRESS as Hex | undefined;

if (!USER) {
  console.error("❌ Set USER_ADDRESS=0x... in env.");
  process.exit(1);
}

const client = createPublicClient({ chain: braga, transport: http() });

const recentMs = Date.now() - 7 * 24 * 60 * 60 * 1000; // last 7 days

const result = await client
  .buildQuery()
  .where([
    eq("app", "mnemos:v1"),
    eq("kind", "memory"),
    gte("importance", 50),
    gte("createdAt", recentMs),
  ])
  .ownedBy(USER)
  .withAttributes(true)
  .withMetadata(true)
  .withPayload(true)
  .orderBy("importance", "number", "desc")
  .limit(10)
  .fetch();

console.log(`Found ${result.entities.length} relevant memories for ${USER}:\n`);

const contextLines: string[] = [];
for (const entity of result.entities) {
  const memory = entity.toJson() as { content: string; tags: string[] };
  const topic = entity.attributes.find((a) => a.key === "topic")?.value;
  const importance = entity.attributes.find((a) => a.key === "importance")?.value;
  console.log(
    `  [${String(importance).padStart(3)}] ${String(topic).padEnd(14)} ${memory.content}`,
  );
  contextLines.push(`- (${topic}) ${memory.content}`);
}

const prompt = `You are an assistant. Apply the user's preferences and context below to every reply.

User preferences and context (from prior sessions, ordered by importance):
${contextLines.join("\n")}

User's request: ...`;

console.log("\n--- Prompt that would be sent to the model ---\n");
console.log(prompt);
