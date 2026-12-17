// The Mnemos schema: what a memory and a conversation look like on Arkiv.
// Every record carries `app` and `kind`, and every query filters on both, so
// results never include other apps' data. Indexed columns can be filtered on.

import { defineSchema, i32, key, str, u64 } from "@arkiv-network/sdk/schema";

export const PROJECT_ATTRIBUTE = "app";
export const PROJECT_ATTRIBUTE_VALUE = "mnemos:v1";
export const KIND_MEMORY = "memory";
export const KIND_CONVERSATION = "conversation";

/** Arkiv deletes every record after 182.5 days at most. */
export const MAX_DAYS = 182;

export const Memories = defineSchema({
  app: str().indexed().default(PROJECT_ATTRIBUTE_VALUE),
  kind: str().indexed().default(KIND_MEMORY),
  agent: str().indexed(),
  topic: str().indexed(),
  importance: i32().indexed(), // 0 to 100
  createdAt: u64().indexed(), // milliseconds since 1970
  conversation: key().indexed().optional(), // the parent conversation's key
  content: str(),
  tags: str(), // a JSON list
  source: str().optional(),
});

export const Conversations = defineSchema({
  app: str().indexed().default(PROJECT_ATTRIBUTE_VALUE),
  kind: str().indexed().default(KIND_CONVERSATION),
  agent: str().indexed(),
  messageCount: i32().indexed(),
  createdAt: u64().indexed(),
  lastUsedAt: u64().indexed(),
  title: str(),
  summary: str().optional(),
});
