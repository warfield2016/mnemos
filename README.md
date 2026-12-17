# Mnemos

[![CI](https://github.com/warfield2016/mnemos/actions/workflows/ci.yml/badge.svg)](https://github.com/warfield2016/mnemos/actions/workflows/ci.yml)

AI memory that belongs to the user. Mnemos stores what an AI assistant should remember on [Arkiv](https://arkiv.network), under the user's own wallet. Any app that uses the same format can read it, and only the owner can change it.

- **Live demo:** https://mnemos.warfield.ai
- **Network:** Arkiv's Rabdi test network (chain id `7794095`)
- **Built for:** the ETHNS × Arkiv challenge

The demo first ran on Arkiv's Braga test network, which no longer answers. Records written there did not move over.

## How it works

Everything runs in the browser. There is no Mnemos server.

1. The browser creates a wallet and keeps its key in `localStorage`.
2. The wallet signs each new memory, and the app sends it to Arkiv.
3. Anyone can read memories by wallet address, without a key.

Each memory records which wallet created it (`$creator`, which never changes) and who owns it (`$owner`). The owner can delete it or pass it to another wallet. The person writing a memory chooses how many days it lasts, and Arkiv deletes it after that. The limit is 182 days.

**Memories are public.** Don't store secrets in them.

## The format

Two kinds of record, defined in [`src/lib/schema.ts`](src/lib/schema.ts). Indexed fields can be searched.

| Memory field | Type | Indexed |
| --- | --- | --- |
| `app` | text, always `mnemos:v1` | yes |
| `kind` | text, always `memory` | yes |
| `agent`, `topic` | text | yes |
| `importance` | number, 0 to 100 | yes |
| `createdAt` | milliseconds | yes |
| `conversation` | key of the parent conversation, optional | yes |
| `content` | text | no |
| `tags` | text holding a JSON list | no |
| `source` | text, optional | no |

A conversation has `app`, `kind`, `agent`, `messageCount`, `createdAt` and `lastUsedAt` (all indexed), plus `title` and an optional `summary`.

All Arkiv apps share one store, so every query must filter on `app = mnemos:v1`.

## Run it

You need [Bun](https://bun.sh) 1.3 or newer.

```bash
git clone https://github.com/warfield2016/mnemos && cd mnemos
bun install
bun run dev
```

Open http://localhost:3000, create a wallet, and get free test GLM from the [faucet](https://hub.arkiv.network/faucet). Writing a memory costs a little of it.

To fill the app with sample memories, put the test wallet's key in `.env.local`, which git ignores:

```bash
echo 'PRIVATE_KEY=0xYOUR_TEST_KEY' > .env.local
bun run --env-file=.env.local scripts/seed.ts
```

## Use it from an agent

`scripts/agent-example.ts` reads a user's memories and builds a prompt from them. It needs only the user's address:

```bash
USER_ADDRESS=0x... bun run scripts/agent-example.ts
```

The [developer guide](https://mnemos.warfield.ai/docs) has the code for reading and writing.

## Limits

- The key sits in `localStorage`, where a malicious script could read it. That is acceptable for test money only. A real product would encrypt it.
- Search works by topic, agent, importance and date. It does not search by meaning.
- The app loads up to 100 memories per query.

## Where things are

| File | What it does |
| --- | --- |
| `src/lib/schema.ts` | The record format |
| `src/lib/entities.ts` | All reads and writes |
| `src/lib/wallet.ts` | Creates, imports and exports the wallet |
| `src/app/` | The pages |
| `scripts/` | Sample data and the agent example |

## License

MIT
