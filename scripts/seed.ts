// Seed sample memories so the UI isn't empty on first load.
//
// Recommended (keeps the key out of shell history):
//   echo 'PRIVATE_KEY=0x...' > .env.local
//   bun run --env-file=.env.local scripts/seed.ts
//
// Writes ~10 memories across 3 conversations and 4 topics, all tagged with
// the project attribute.

import {
  createWalletClient,
  http,
  jsonToPayload,
  type CreateEntityParameters,
} from "@arkiv-network/sdk";
import { braga } from "@arkiv-network/sdk/chains";
import { privateKeyToAccount } from "@arkiv-network/sdk/accounts";
import { ExpirationTime } from "@arkiv-network/sdk/utils";
import type { Hex } from "viem";

const PROJECT_ATTRIBUTE = "app";
const PROJECT_ATTRIBUTE_VALUE = "mnemos:v1";
const PK = process.env.PRIVATE_KEY as Hex | undefined;

if (!PK) {
  console.error(
    "❌ Set PRIVATE_KEY=0x... in env. Get test GLM from https://braga.hoodi.arkiv.network/faucet/",
  );
  process.exit(1);
}

const account = privateKeyToAccount(PK);
const client = createWalletClient({
  chain: braga,
  transport: http(),
  account,
});

console.log("Seeding from", account.address);

// ----- Conversations first ---------------------------------------------------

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
  const now = Date.now();
  const params: CreateEntityParameters = {
    payload: jsonToPayload({
      title: conv.title,
      agent: conv.agent,
      summary: conv.summary,
    }),
    attributes: [
      { key: PROJECT_ATTRIBUTE, value: PROJECT_ATTRIBUTE_VALUE },
      { key: "kind", value: "conversation" },
      { key: "agent", value: conv.agent },
      { key: "messageCount", value: 0 },
      { key: "createdAt", value: now },
      { key: "lastUsedAt", value: now },
    ],
    contentType: "application/json",
    expiresIn: ExpirationTime.fromDays(90),
  };
  const { entityKey, txHash } = await client.createEntity(params);
  console.log(`  conv  ${conv.title.padEnd(30)} → ${entityKey}  tx=${txHash}`);
  convKeys.push(entityKey);
}

// ----- Memories --------------------------------------------------------------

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
      "Always store importance and createdAt as numeric attributes — Arkiv needs them indexed for range queries.",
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
for (const m of memories) {
  i++;
  const params: CreateEntityParameters = {
    payload: jsonToPayload({
      content: m.content,
      tags: m.tags,
      source: `seed-script:${i}`,
    }),
    attributes: [
      { key: PROJECT_ATTRIBUTE, value: PROJECT_ATTRIBUTE_VALUE },
      { key: "kind", value: "memory" },
      { key: "agent", value: m.agent },
      { key: "topic", value: m.topic },
      { key: "importance", value: m.importance },
      { key: "createdAt", value: Date.now() },
      { key: "conversation", value: convKeys[m.conv] },
    ],
    contentType: "application/json",
    expiresIn: ExpirationTime.fromDays(30),
  };
  const { entityKey, txHash } = await client.createEntity(params);
  console.log(
    `  mem   ${String(i).padStart(2)} [${m.topic.padEnd(12)}] → ${entityKey}  tx=${txHash}`,
  );
}

console.log("\n✓ Seed complete. Reload Mnemos to see the entries.");
