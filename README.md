# Mnemos — Agent memory you actually own

> A wallet-owned memory layer for AI agents, built on [Arkiv](https://arkiv.network).
> Submission for the **ETHNS × Arkiv Challenge** (AI theme).

Mnemos turns "agent memory" into something the user controls. Every memory is an Arkiv entity, signed by the user's wallet, queryable by any compatible client. Sign out of one app, sign into another, and your context follows you — because the data lives on the ledger, not in the platform.

- **Live demo:** _to be deployed on Vercel — link will be added before submission_
- **Network:** Arkiv Braga testnet (chain id `60138453102`)
- **Project attribute:** `app = mnemos:v1`
- **Entity kinds:** `memory`, `conversation`

---

## Why this is interesting

| Property                | What it gives you                                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `$creator` (immutable)  | Tamper-proof attribution. You can prove which agent wrote which memory, forever.                                                        |
| `$owner` (mutable)      | The user can transfer or burn a memory. No platform decides for them.                                                                   |
| Shared attribute keys   | A `memory` references its parent `conversation` by storing its entity key — Arkiv's "JOIN-less" relationship pattern.                   |
| Numeric attributes      | `importance` and `createdAt` support range queries (`gte`, `lte`) — so "high-importance memories from the last 24h" is a single query.  |
| `expiresIn`             | Set a lifetime per memory; Arkiv garbage-collects it automatically. Privacy property the platform layer can't break.                    |

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (Next.js 16 App Router, all client-side)               │
│                                                                 │
│  ┌─────────────────┐   ┌─────────────────┐   ┌──────────────┐  │
│  │  Wallet (in     │   │  Arkiv SDK      │   │  React UI    │  │
│  │  localStorage,  │──▶│  (Viem-based)   │──▶│  (Tailwind)  │  │
│  │  generated      │   │                 │   │              │  │
│  │  client-side)   │   └────────┬────────┘   └──────────────┘  │
│  └─────────────────┘            │                              │
└────────────────────────────────┼──────────────────────────────┘
                                 │ HTTPS JSON-RPC
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│           Arkiv Braga testnet (DB-Chain on Ethereum L2)         │
│                                                                 │
│   memory   ┐                                                    │
│   memory   ┼──── shared attr: { conversation: <entity key> }    │
│   memory   ┘                                                    │
│   conversation  ┐                                               │
│   conversation  ┼──── all tagged with { app: "mnemos:v1" }      │
│   conversation  ┘                                               │
└─────────────────────────────────────────────────────────────────┘
```

No backend. The user's wallet signs every write. Reads are anonymous via a public RPC client. The "server" is the Arkiv DB-Chain itself.

### Entity schemas

**Memory** (`kind = "memory"`)

```ts
attributes: [
  { key: "app",          value: "mnemos:v1"    },  // PROJECT_ATTRIBUTE
  { key: "kind",         value: "memory"       },
  { key: "agent",        value: "claude"       },  // claude | gpt | gemini | ...
  { key: "topic",        value: "preferences"  },  // free-form
  { key: "importance",   value: 80             },  // numeric — range-queryable
  { key: "createdAt",    value: 1716480000000  },  // numeric — range-queryable
  { key: "conversation", value: "0xabc..."     },  // optional — parent entity key
]
payload: { content: string, tags: string[], source?: string }   // JSON
contentType: "application/json"
expiresIn: 30 days  (configurable per memory)
```

**Conversation** (`kind = "conversation"`)

```ts
attributes: [
  { key: "app",          value: "mnemos:v1"    },
  { key: "kind",         value: "conversation" },
  { key: "agent",        value: "claude"       },
  { key: "messageCount", value: 0              },  // numeric
  { key: "createdAt",    value: 1716480000000  },  // numeric
  { key: "lastUsedAt",   value: 1716480000000  },  // numeric
]
payload: { title: string, summary?: string, agent: string }   // JSON
contentType: "application/json"
expiresIn: 90 days
```

A Memory references its parent Conversation by **storing the conversation's entity key under the `conversation` attribute**. Arkiv has no foreign keys — relationships are shared-attribute lookups.

---

## Setup

### Requirements

- [Bun](https://bun.sh) 1.3+ (or Node 22.10+) — the Arkiv SDK requires a modern runtime
- A modern browser

### Install + run

```bash
git clone <this repo>
cd mnemos
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` is required — the Braga RPC and chain config are baked in.

### Get test GLM

1. Click **Generate new wallet** on the home page (or import an existing private key).
2. Click **Get test GLM ↗** in the wallet panel — opens the [Braga faucet](https://braga.hoodi.arkiv.network/faucet/).
3. Paste your address. Wait a few seconds for the drip to land.
4. Your in-app balance updates every 15 seconds — once GLM lands you can start writing memories.

### Seed sample data

The repo includes a Bun script that writes ~10 sample memories so judges see populated UI immediately:

```bash
PRIVATE_KEY=0xYOUR_FUNDED_KEY bun run scripts/seed.ts
```

---

## How an agent integrates

The whole point of Mnemos: it's a **schema**, not a service. An external agent (Claude, GPT, a local Llama, anything) integrates by reading and writing Arkiv entities that follow the Mnemos schema. The user controls the data because they control the signing key.

See the **For agents** page in the app, or `scripts/agent-example.ts` in this repo, for full code examples. The TL;DR:

```ts
import { createPublicClient, http } from "@arkiv-network/sdk";
import { braga } from "@arkiv-network/sdk/chains";
import { eq, gte } from "@arkiv-network/sdk/query";

const client = createPublicClient({ chain: braga, transport: http() });

// Recall before generating
const memories = await client
  .buildQuery()
  .where([
    eq("app", "mnemos:v1"),
    eq("kind", "memory"),
    eq("topic", "preferences"),
    gte("importance", 50),
  ])
  .ownedBy(userAddress)
  .withPayload(true)
  .orderBy("createdAt", "number", "desc")
  .limit(20)
  .fetch();

const context = memories.entities.map((e) => e.toJson().content).join("\n");
const prompt = `User preferences from prior sessions:\n${context}\n\nNow: ${userInput}`;
```

---

## Code map

```
src/
├── app/
│   ├── layout.tsx               Root layout, fonts, providers
│   ├── providers.tsx            Wallet + toast contexts (client)
│   ├── page.tsx                 Landing
│   ├── memories/page.tsx        Memory CRUD + filter bar
│   ├── conversations/page.tsx   Conversation CRUD
│   └── docs/page.tsx            Integration guide
├── components/
│   ├── TopBar.tsx               Nav + wallet chip
│   ├── WalletPanel.tsx          Generate / import / export / sign out
│   ├── MemoryComposer.tsx       Write memory form
│   ├── MemoryCard.tsx           Read view with $creator / $owner links
│   ├── ConversationComposer.tsx
│   └── ConversationCard.tsx
└── lib/
    ├── arkiv.ts                 SDK clients + PROJECT_ATTRIBUTE constants
    ├── wallet.ts                In-browser keypair (generate / import / export)
    ├── balance.ts               GLM balance via publicClient
    ├── entities.ts              ★ All Arkiv reads + writes — the only file
    │                              that imports createEntity / buildQuery
    ├── types.ts                 Memory + Conversation domain types
    └── format.ts                truncateHex, relativeTime, formatGlm

scripts/
├── seed.ts                      Seeds sample memories from PRIVATE_KEY
└── agent-example.ts             Standalone "external agent recall" demo
```

The file you most want to read is **[src/lib/entities.ts](src/lib/entities.ts)** — it's the entire Arkiv-facing layer in ~180 lines.

---

## Design decisions worth flagging

1. **In-browser ephemeral keypairs.** A wallet is generated on first visit and kept in `localStorage`. Trade-off: localStorage is XSS-readable, but the alternative (MetaMask + add-custom-network friction) would lose 90% of judges before they see a memory get written. A production version would WebCrypto-encrypt the key with a user passphrase.
2. **Numeric vs. string attributes.** `importance` and `createdAt` are stored as numbers so Arkiv indexes them for range queries. Everything else (`topic`, `agent`, `kind`, `app`) is a string because we only need equality. This is a one-way decision per entity — see [`src/lib/entities.ts`](src/lib/entities.ts) for the schema.
3. **The PROJECT_ATTRIBUTE is just a string.** Arkiv has no separate databases — every entity lives in one shared, queryable store. The project attribute is the *only* mechanism that scopes our app's data. Every Mnemos query filters on `eq("app", "mnemos:v1")`. Without it, queries would return noise from every Arkiv app.
4. **No backend.** Every Arkiv call happens in the browser. There's no API route to compromise, no database to leak. The price is that the user must hold their own key.
5. **Auto-expiry as privacy.** Memory `expiresIn` defaults to 30 days, configurable 1–365 per memory. Conversations default to 90. After expiry, Arkiv garbage-collects the entity — a hard privacy property the platform layer cannot break.

---

## License

MIT
