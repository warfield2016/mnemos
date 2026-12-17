// All of Mnemos's reads and writes. The record layout is in schema.ts.

import { ExpirationTime } from "@arkiv-network/sdk";
import { and, desc, eq, gte } from "@arkiv-network/sdk/query";
import { i32, key, u64 } from "@arkiv-network/sdk/schema";
import type { Hex } from "viem";

import { getPublicClient, getWalletClient } from "./arkiv";
import {
  Conversations,
  KIND_CONVERSATION,
  KIND_MEMORY,
  MAX_DAYS,
  Memories,
  PROJECT_ATTRIBUTE_VALUE,
} from "./schema";
import type {
  Conversation,
  ConversationDraft,
  Memory,
  MemoryDraft,
} from "./types";

const lifetime = (days: number, fallback: number) =>
  ExpirationTime.fromDays(Math.min(MAX_DAYS, Math.max(1, days || fallback)));

/** The network only says "execution error" when a wallet is empty, so check first. */
async function fundedWallet(privateKey: Hex) {
  const wallet = getWalletClient(privateKey);
  const { address } = wallet.account;
  if ((await getPublicClient().getBalance({ address })) === BigInt(0))
    throw new Error(
      "This wallet has no test GLM yet. Get some free from the faucet, then try again.",
    );
  return wallet;
}

// ============================================================================
// Memory
// ============================================================================

export async function createMemory(
  privateKey: Hex,
  draft: MemoryDraft,
): Promise<{ entityKey: Hex; txHash: string }> {
  const wallet = await fundedWallet(privateKey);
  return wallet.createEntity(
    Memories,
    {
      agent: draft.agent,
      topic: draft.topic,
      importance: i32(clampImportance(draft.importance)),
      createdAt: u64(BigInt(Date.now())),
      content: draft.content,
      tags: JSON.stringify(draft.tags),
      ...(draft.conversationKey
        ? { conversation: key(draft.conversationKey) }
        : {}),
      ...(draft.source ? { source: draft.source } : {}),
    },
    { expiration: lifetime(draft.expiresInDays, 30) },
  );
}

export async function deleteEntity(
  privateKey: Hex,
  entityKey: Hex,
): Promise<{ txHash: string }> {
  return getWalletClient(privateKey).deleteEntity({ entityKey });
}

export async function listMemories(
  owner: Hex,
  opts: {
    conversationKey?: Hex;
    topic?: string;
    agent?: string;
    sinceMs?: number;
    minImportance?: number;
    limit?: number;
  } = {},
): Promise<Memory[]> {
  const filters = [
    eq("app", PROJECT_ATTRIBUTE_VALUE),
    eq("kind", KIND_MEMORY),
    ...(opts.conversationKey
      ? [eq("conversation", key(opts.conversationKey))]
      : []),
    ...(opts.topic ? [eq("topic", opts.topic)] : []),
    ...(opts.agent ? [eq("agent", opts.agent)] : []),
    ...(opts.sinceMs !== undefined
      ? [gte("createdAt", u64(BigInt(opts.sinceMs)))]
      : []),
    ...(opts.minImportance !== undefined
      ? [gte("importance", i32(clampImportance(opts.minImportance)))]
      : []),
  ];

  const page = await getPublicClient()
    .select()
    .from(Memories)
    .where(and(...filters))
    .ownedBy(owner)
    .orderBy(desc("createdAt"))
    .limit(opts.limit ?? 50)
    .fetch();

  return page.entities.map((e) => ({
    entityKey: e.$key,
    owner: e.$owner,
    creator: e.$creator,
    conversationKey: e.conversation?.value ?? null,
    agent: e.agent.value,
    topic: e.topic.value,
    importance: e.importance.value,
    createdAt: Number(e.createdAt.value),
    content: e.content.value,
    tags: parseTags(e.tags.value),
    source: e.source?.value,
  }));
}

// ============================================================================
// Conversation
// ============================================================================

export async function createConversation(
  privateKey: Hex,
  draft: ConversationDraft,
): Promise<{ entityKey: Hex; txHash: string }> {
  const now = u64(BigInt(Date.now()));
  const wallet = await fundedWallet(privateKey);
  return wallet.createEntity(
    Conversations,
    {
      agent: draft.agent,
      messageCount: i32(0),
      createdAt: now,
      lastUsedAt: now,
      title: draft.title,
      ...(draft.summary ? { summary: draft.summary } : {}),
    },
    { expiration: lifetime(draft.expiresInDays, 90) },
  );
}

export async function listConversations(
  owner: Hex,
  opts: { agent?: string; limit?: number } = {},
): Promise<Conversation[]> {
  const page = await getPublicClient()
    .select()
    .from(Conversations)
    .where(
      and(
        eq("app", PROJECT_ATTRIBUTE_VALUE),
        eq("kind", KIND_CONVERSATION),
        ...(opts.agent ? [eq("agent", opts.agent)] : []),
      ),
    )
    .ownedBy(owner)
    .orderBy(desc("lastUsedAt"))
    .limit(opts.limit ?? 50)
    .fetch();

  return page.entities.map((e) => ({
    entityKey: e.$key,
    owner: e.$owner,
    creator: e.$creator,
    title: e.title.value,
    agent: e.agent.value,
    summary: e.summary?.value,
    messageCount: e.messageCount.value,
    createdAt: Number(e.createdAt.value),
    lastUsedAt: Number(e.lastUsedAt.value),
  }));
}

function parseTags(text: string): string[] {
  try {
    const tags = JSON.parse(text);
    return Array.isArray(tags) ? tags.map(String) : [];
  } catch {
    return [];
  }
}

function clampImportance(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}
