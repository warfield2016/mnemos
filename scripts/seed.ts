// Seed sample memories so the UI isn't empty on first load.
//
// Recommended (keeps the key out of shell history):
//   echo 'PRIVATE_KEY=0x...' > .env.local
//   bun run --env-file=.env.local scripts/seed.ts
//
// Writes 9 memories across 3 conversations, using the same code as the app.

import type { Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { FAUCET_URL } from "../src/lib/arkiv";
import { createConversation, createMemory } from "../src/lib/entities";

const PK = process.env.PRIVATE_KEY as Hex | undefined;

if (!PK) {
  console.error(`Set PRIVATE_KEY=0x... first. Get test GLM from ${FAUCET_URL}`);
  process.exit(1);
}

console.log("Seeding from", privateKeyToAccount(PK).address);

type SeedConv = { title: string; agent: string; summary: string };
const conversations: SeedConv[] = [
  {
    title: "Mnemos planning",
    agent: "gemini",
    summary: "Designing the agent-memory-on-Arkiv submission.",
  },
  {
    title: "Onboarding to TypeScript",
    agent: "gpt",
    summary: "Migrating from Python tooling to TS for a Next.js app.",
  },
  {
    title: "Solo founder cadence",
    agent: "gemini",
    summary: "Weekly rhythm, focus blocks, and energy management.",
  },
];

const convKeys: Hex[] = [];
for (const conv of conversations) {
  const { entityKey, txHash } = await createConversation(PK, {
    ...conv,
    expiresInDays: 90,
  });
  console.log(`  conv  ${conv.title.padEnd(30)} → ${entityKey}  tx=${txHash}`);
  convKeys.push(entityKey);
}

type SeedMem = {
  conv: number;
  agent: string;
  topic: string;
  importance: number;
  content: string;
  tags: string[];
};

const memories: SeedMem[] = [
  {
    conv: 0,
    agent: "gemini",
    topic: "preferences",
    importance: 90,
    content:
      "User prefers TypeScript over Python for backend work. Uses Bun as runtime.",
    tags: ["typescript", "bun"],
  },
  {
    conv: 0,
    agent: "gemini",
    topic: "context",
    importance: 70,
    content:
      "Mnemos PROJECT_ATTRIBUTE is `app = mnemos:v1`. Every entity and query filters on it.",
    tags: ["mnemos", "schema"],
  },
  {
    conv: 0,
    agent: "gemini",
    topic: "instructions",
    importance: 80,
    content:
      "Always store importance and createdAt as indexed numbers, so Arkiv can filter them by range.",
    tags: ["arkiv", "indexing"],
  },
  {
    conv: 1,
    agent: "gpt",
    topic: "facts",
    importance: 60,
    content:
      "Next.js 16 made Turbopack the default; webpack is now opt-in via --webpack.",
    tags: ["nextjs", "turbopack"],
  },
  {
    conv: 1,
    agent: "gpt",
    topic: "facts",
    importance: 50,
    content:
      "Arkiv's TypeScript SDK extends Viem. `createPublicClient` and `createWalletClient` are drop-in replacements.",
    tags: ["arkiv", "viem"],
  },
  {
    conv: 1,
    agent: "gpt",
    topic: "todo",
    importance: 40,
    content:
      "Wire up Suspense boundaries on the memories route if we later turn on cacheComponents.",
    tags: ["nextjs"],
  },
  {
    conv: 2,
    agent: "gemini",
    topic: "preferences",
    importance: 75,
    content:
      "User does best focused work in the morning (8am–12pm). Schedule deep work then.",
    tags: ["focus", "schedule"],
  },
  {
    conv: 2,
    agent: "gemini",
    topic: "people",
    importance: 65,
    content:
      "Hackathon submission deadline coordinated with the Arkiv team in #ethns-arkiv-challenge.",
    tags: ["arkiv", "ethns"],
  },
  {
    conv: 2,
    agent: "gemini",
    topic: "instructions",
    importance: 85,
    content:
      "Before shipping any week's release, run a 15-minute self-pre-mortem: what's the one thing most likely to break this?",
    tags: ["process", "premortem"],
  },
];

let i = 0;
for (const { conv, ...memory } of memories) {
  i++;
  const { entityKey, txHash } = await createMemory(PK, {
    ...memory,
    conversationKey: convKeys[conv],
    source: `seed-script:${i}`,
    expiresInDays: 30,
  });
  console.log(
    `  mem   ${String(i).padStart(2)} [${memory.topic.padEnd(12)}] → ${entityKey}  tx=${txHash}`,
  );
}

console.log("\nDone. Reload Mnemos to see the entries.");
