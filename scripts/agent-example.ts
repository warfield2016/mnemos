// How an external AI agent recalls Mnemos memories and threads them into
// a prompt. No private key needed; recall is anonymous. Any agent with the
// user's address can read what the UI reads.
//
// Usage:
//   USER_ADDRESS=0x... bun run scripts/agent-example.ts

import type { Hex } from "viem";
import { listMemories } from "../src/lib/entities";

const USER = process.env.USER_ADDRESS as Hex | undefined;

if (!USER) {
  console.error("Set USER_ADDRESS=0x... first.");
  process.exit(1);
}

const memories = await listMemories(USER, {
  sinceMs: Date.now() - 7 * 24 * 60 * 60 * 1000, // the last 7 days
  minImportance: 50,
  limit: 10,
});
memories.sort((a, b) => b.importance - a.importance);

console.log(`Found ${memories.length} relevant memories for ${USER}:\n`);

const contextLines: string[] = [];
for (const m of memories) {
  console.log(
    `  [${String(m.importance).padStart(3)}] ${m.topic.padEnd(14)} ${m.content}`,
  );
  contextLines.push(`- (${m.topic}) ${m.content}`);
}

const prompt = `You are an assistant. Apply the user's preferences and context below to every reply.

User preferences and context (from prior sessions, ordered by importance):
${contextLines.join("\n")}

User's request: ...`;

console.log("\n--- Prompt that would be sent to the model ---\n");
console.log(prompt);
