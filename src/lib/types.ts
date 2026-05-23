/**
 * Mnemos domain types and their mapping onto Arkiv entities.
 *
 * Two entity kinds: Memory and Conversation. Both carry the project
 * attribute (`app = "mnemos:v1"`) so we can find them on the shared ledger.
 * A Memory references its parent Conversation by storing the conversation's
 * entityKey in a `conversation` attribute — that shared key is how Arkiv
 * relationships work.
 */

import type { Hex } from "viem";

export type EntityKind = "memory" | "conversation";

export type Memory = {
  entityKey: Hex;
  owner: Hex;
  creator: Hex;
  expiresAtBlock?: bigint;
  conversationKey: Hex | null;
  agent: string;
  topic: string;
  importance: number;
  createdAt: number;
  content: string;
  tags: string[];
  source?: string;
};

export type Conversation = {
  entityKey: Hex;
  owner: Hex;
  creator: Hex;
  expiresAtBlock?: bigint;
  title: string;
  agent: string;
  summary?: string;
  messageCount: number;
  createdAt: number;
  lastUsedAt: number;
};

export type MemoryDraft = {
  content: string;
  topic: string;
  agent: string;
  importance: number;
  conversationKey: Hex | null;
  tags: string[];
  source?: string;
  expiresInDays: number;
};

export type ConversationDraft = {
  title: string;
  agent: string;
  summary?: string;
  expiresInDays: number;
};

export const KNOWN_AGENTS = [
  "claude",
  "gpt",
  "gemini",
  "grok",
  "deepseek",
  "kimi",
  "local",
  "custom",
] as const;

export const TOPIC_SUGGESTIONS = [
  "preferences",
  "facts",
  "context",
  "instructions",
  "people",
  "projects",
  "todo",
] as const;
