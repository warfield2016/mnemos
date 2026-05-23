/**
 * High-level CRUD for Mnemos entities. This file is the only place that
 * touches the Arkiv SDK's createEntity / buildQuery / deleteEntity — the
 * rest of the app deals in plain Memory and Conversation objects.
 *
 * Two invariants we enforce here:
 *
 * 1. Every entity created carries the PROJECT_ATTRIBUTE plus a `kind`
 *    discriminator. Queries always filter on both — without `kind`, a query
 *    for "my memories" would return conversations too.
 *
 * 2. Numeric attributes (importance, createdAt, messageCount) get a `number`
 *    value so Arkiv indexes them as range-queryable. Everything else is
 *    string. This is a one-way decision per entity — see lib/types.ts.
 */

import {
  jsonToPayload,
  type Attribute,
  type CreateEntityParameters,
  type Entity,
} from "@arkiv-network/sdk";
import { ExpirationTime } from "@arkiv-network/sdk/utils";
import { eq, gte } from "@arkiv-network/sdk/query";
import type { Hex } from "viem";

import {
  PROJECT_ATTRIBUTE,
  PROJECT_ATTRIBUTE_VALUE,
  getPublicClient,
  getWalletClient,
} from "./arkiv";
import type {
  Conversation,
  ConversationDraft,
  Memory,
  MemoryDraft,
} from "./types";

const KIND_MEMORY = "memory";
const KIND_CONVERSATION = "conversation";

const projectPredicate = () => eq(PROJECT_ATTRIBUTE, PROJECT_ATTRIBUTE_VALUE);
const kindPredicate = (kind: string) => eq("kind", kind);

// ============================================================================
// Memory
// ============================================================================

export async function createMemory(
  privateKey: Hex,
  draft: MemoryDraft,
): Promise<{ entityKey: Hex; txHash: string }> {
  const client = getWalletClient(privateKey);
  const now = Date.now();

  const attributes: Attribute[] = [
    { key: PROJECT_ATTRIBUTE, value: PROJECT_ATTRIBUTE_VALUE },
    { key: "kind", value: KIND_MEMORY },
    { key: "agent", value: draft.agent },
    { key: "topic", value: draft.topic },
    { key: "importance", value: clampImportance(draft.importance) },
    { key: "createdAt", value: now },
  ];

  if (draft.conversationKey) {
    attributes.push({ key: "conversation", value: draft.conversationKey });
  }

  const body = {
    content: draft.content,
    tags: draft.tags,
    source: draft.source,
  };

  const params: CreateEntityParameters = {
    payload: jsonToPayload(body),
    attributes,
    contentType: "application/json",
    expiresIn: ExpirationTime.fromDays(draft.expiresInDays || 30),
  };

  const result = await client.createEntity(params);
  return { entityKey: result.entityKey, txHash: result.txHash };
}

export async function deleteEntity(
  privateKey: Hex,
  entityKey: Hex,
): Promise<{ txHash: string }> {
  const client = getWalletClient(privateKey);
  const result = await client.deleteEntity({ entityKey });
  return { txHash: result.txHash };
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
  const client = getPublicClient();

  const predicates = [projectPredicate(), kindPredicate(KIND_MEMORY)];
  if (opts.conversationKey)
    predicates.push(eq("conversation", opts.conversationKey));
  if (opts.topic) predicates.push(eq("topic", opts.topic));
  if (opts.agent) predicates.push(eq("agent", opts.agent));
  if (opts.sinceMs !== undefined)
    predicates.push(gte("createdAt", opts.sinceMs));
  if (opts.minImportance !== undefined)
    predicates.push(gte("importance", clampImportance(opts.minImportance)));

  const result = await client
    .buildQuery()
    .where(predicates)
    .ownedBy(owner)
    .withAttributes(true)
    .withMetadata(true)
    .withPayload(true)
    .orderBy("createdAt", "number", "desc")
    .limit(opts.limit ?? 50)
    .fetch();

  return result.entities.map(entityToMemory);
}

// ============================================================================
// Conversation
// ============================================================================

export async function createConversation(
  privateKey: Hex,
  draft: ConversationDraft,
): Promise<{ entityKey: Hex; txHash: string }> {
  const client = getWalletClient(privateKey);
  const now = Date.now();

  const attributes: Attribute[] = [
    { key: PROJECT_ATTRIBUTE, value: PROJECT_ATTRIBUTE_VALUE },
    { key: "kind", value: KIND_CONVERSATION },
    { key: "agent", value: draft.agent },
    { key: "messageCount", value: 0 },
    { key: "createdAt", value: now },
    { key: "lastUsedAt", value: now },
  ];

  const body = {
    title: draft.title,
    agent: draft.agent,
    summary: draft.summary,
  };

  const params: CreateEntityParameters = {
    payload: jsonToPayload(body),
    attributes,
    contentType: "application/json",
    expiresIn: ExpirationTime.fromDays(draft.expiresInDays || 90),
  };

  const result = await client.createEntity(params);
  return { entityKey: result.entityKey, txHash: result.txHash };
}

export async function listConversations(
  owner: Hex,
  opts: { agent?: string; limit?: number } = {},
): Promise<Conversation[]> {
  const client = getPublicClient();

  const predicates = [projectPredicate(), kindPredicate(KIND_CONVERSATION)];
  if (opts.agent) predicates.push(eq("agent", opts.agent));

  const result = await client
    .buildQuery()
    .where(predicates)
    .ownedBy(owner)
    .withAttributes(true)
    .withMetadata(true)
    .withPayload(true)
    .orderBy("lastUsedAt", "number", "desc")
    .limit(opts.limit ?? 50)
    .fetch();

  return result.entities.map(entityToConversation);
}

// ============================================================================
// Entity → domain mappers
// ============================================================================

function findAttr(entity: Entity, key: string): string | number | undefined {
  return entity.attributes.find((a) => a.key === key)?.value;
}

function entityToMemory(entity: Entity): Memory {
  const json = safeJson(entity);
  const conv = findAttr(entity, "conversation");
  return {
    entityKey: entity.key,
    owner: entity.owner ?? ("0x0" as Hex),
    creator: entity.creator ?? ("0x0" as Hex),
    expiresAtBlock: entity.expiresAtBlock,
    conversationKey: (conv as Hex) ?? null,
    agent: String(findAttr(entity, "agent") ?? "unknown"),
    topic: String(findAttr(entity, "topic") ?? "general"),
    importance: Number(findAttr(entity, "importance") ?? 50),
    createdAt: Number(findAttr(entity, "createdAt") ?? 0),
    content: json?.content ?? "",
    tags: Array.isArray(json?.tags) ? json.tags : [],
    source: json?.source,
  };
}

function entityToConversation(entity: Entity): Conversation {
  const json = safeJson(entity);
  return {
    entityKey: entity.key,
    owner: entity.owner ?? ("0x0" as Hex),
    creator: entity.creator ?? ("0x0" as Hex),
    expiresAtBlock: entity.expiresAtBlock,
    title: json?.title ?? "Untitled",
    agent: String(findAttr(entity, "agent") ?? "unknown"),
    summary: json?.summary,
    messageCount: Number(findAttr(entity, "messageCount") ?? 0),
    createdAt: Number(findAttr(entity, "createdAt") ?? 0),
    lastUsedAt: Number(findAttr(entity, "lastUsedAt") ?? 0),
  };
}

function safeJson(entity: Entity): any {
  if (!entity.payload) return null;
  try {
    return entity.toJson();
  } catch {
    return null;
  }
}

function clampImportance(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}
