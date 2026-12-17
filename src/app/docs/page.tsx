import Link from "next/link";
import {
  CHAIN,
  EXPLORER_URL,
  FAUCET_URL,
  PROJECT_ATTRIBUTE,
  PROJECT_ATTRIBUTE_VALUE,
} from "@/lib/arkiv";
import { MAX_DAYS } from "@/lib/schema";

export const metadata = {
  title: "Mnemos: guide for developers",
  description:
    "How an AI agent reads and writes Mnemos memories on Arkiv, with code.",
};

const SCHEMA_SAMPLE = `import { defineSchema, i32, key, str, u64 } from "@arkiv-network/sdk/schema";

const Memories = defineSchema({
  app: str().indexed().default("${PROJECT_ATTRIBUTE_VALUE}"),
  kind: str().indexed().default("memory"),
  agent: str().indexed(),
  topic: str().indexed(),
  importance: i32().indexed(),               // 0 to 100
  createdAt: u64().indexed(),                // milliseconds
  conversation: key().indexed().optional(),  // the conversation's key
  content: str(),
  tags: str(),                               // a JSON list
  source: str().optional(),
});`;

const READ_SAMPLE = `import { createPublicClient } from "@arkiv-network/sdk";
import { rabdi } from "@arkiv-network/sdk/chains";
import { and, desc, eq, gte } from "@arkiv-network/sdk/query";
import { i32 } from "@arkiv-network/sdk/schema";
import { http } from "viem";

const client = createPublicClient({
  chain: rabdi({ accessKey: "" }),
  transport: http(),
});

const page = await client
  .select()
  .from(Memories)
  .where(and(
    eq("${PROJECT_ATTRIBUTE}", "${PROJECT_ATTRIBUTE_VALUE}"),
    eq("kind", "memory"),
    eq("topic", "preferences"),
    gte("importance", i32(50)),
  ))
  .ownedBy(userAddress)        // the user's wallet
  .orderBy(desc("createdAt"))
  .limit(20)
  .fetch();

for (const memory of page.entities) console.log(memory.content.value);`;

const WRITE_SAMPLE = `import { createWalletClient, ExpirationTime } from "@arkiv-network/sdk";
import { rabdi } from "@arkiv-network/sdk/chains";
import { i32, u64 } from "@arkiv-network/sdk/schema";
import { http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const wallet = createWalletClient({
  chain: rabdi({ accessKey: "" }),
  transport: http(),
  account: privateKeyToAccount(userPrivateKey),
});

const { entityKey, txHash } = await wallet.createEntity(
  Memories,
  {
    agent: "gpt",
    topic: "preferences",
    importance: i32(80),
    createdAt: u64(BigInt(Date.now())),
    content: "User prefers TypeScript over Python for backend work.",
    tags: JSON.stringify(["typescript", "backend"]),
  },
  { expiration: ExpirationTime.fromDays(30) },
);`;

const RECALL_SAMPLE = `async function recall(userAddress: \`0x\${string}\`, topic: string) {
  const page = await client
    .select({ content: true })
    .from(Memories)
    .where(and(
      eq("${PROJECT_ATTRIBUTE}", "${PROJECT_ATTRIBUTE_VALUE}"),
      eq("kind", "memory"),
      eq("topic", topic),
    ))
    .ownedBy(userAddress)
    .orderBy(desc("importance"))
    .limit(10)
    .fetch();

  return page.entities.map((m) => m.content.value);
}

const preferences = await recall(userAddress, "preferences");
const prompt = \`What you know about the user:\\n\${preferences.join("\\n")}\`;`;

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-100">
        Add Mnemos to your agent
      </h1>
      <p className="mt-4 text-base leading-relaxed text-zinc-400">
        Mnemos is a shared record format on Arkiv. There is no Mnemos server
        and no API key. If your agent uses this format, it can read a
        user&apos;s memories, and write new ones when the user signs them.
      </p>

      <Section title="1. The format" anchor="schema">
        <p>
          A memory has these fields. The indexed ones can be searched. Keep the
          names and types the same, or Mnemos won&apos;t find your records.
        </p>
        <Code>{SCHEMA_SAMPLE}</Code>
      </Section>

      <Section title="2. Read memories" anchor="read">
        <p>
          Reading needs no wallet. Filter by{" "}
          <code>
            {PROJECT_ATTRIBUTE} = {PROJECT_ATTRIBUTE_VALUE}
          </code>{" "}
          and by the user&apos;s address, or you will get other apps&apos;
          records too.
        </p>
        <Code>{READ_SAMPLE}</Code>
      </Section>

      <Section title="3. Write a memory" anchor="write">
        <p>
          The user&apos;s wallet signs every write. This demo keeps the key in
          the browser&apos;s <code>localStorage</code>, which is fine for test
          money and not for real funds.
        </p>
        <Code>{WRITE_SAMPLE}</Code>
      </Section>

      <Section title="4. Use memories in a prompt" anchor="recall">
        <p>
          Fetch the memories that fit the topic before the model answers, and
          add them to the prompt. Save anything new afterwards.
        </p>
        <Code>{RECALL_SAMPLE}</Code>
      </Section>

      <Section title="5. Good to know" anchor="why">
        <ul className="list-disc space-y-2 pl-5">
          <li>Everything on Arkiv is public. Don&apos;t store secrets in a memory.</li>
          <li>
            <code className="font-mono">$creator</code> never changes, so you
            can check which wallet wrote a memory.
          </li>
          <li>
            The owner can delete a memory or pass it to another wallet.
          </li>
          <li>
            Arkiv deletes a memory when its time is up, after {MAX_DAYS} days
            at most.
          </li>
          <li>
            Search is by topic, importance and date. It does not search by
            meaning.
          </li>
        </ul>
      </Section>

      <Section title="Network details" anchor="network">
        <ul className="space-y-1 font-mono text-xs text-zinc-400">
          <li>
            chain: <span className="text-zinc-200">{CHAIN.name}</span> (test
            network, id <span className="text-zinc-200">{CHAIN.id}</span>)
          </li>
          <li>
            rpc:{" "}
            <span className="text-zinc-200">
              {CHAIN.rpcUrls.default.http[0]}
            </span>
          </li>
          <li>
            faucet:{" "}
            <a
              className="text-violet-400 hover:underline"
              href={FAUCET_URL}
              target="_blank"
              rel="noreferrer"
            >
              {FAUCET_URL}
            </a>
          </li>
          <li>
            explorer:{" "}
            <a
              className="text-violet-400 hover:underline"
              href={EXPLORER_URL}
              target="_blank"
              rel="noreferrer"
            >
              {EXPLORER_URL}
            </a>
          </li>
          <li>
            sdk:{" "}
            <span className="text-zinc-200">
              @arkiv-network/sdk{" "}
              <span className="text-zinc-500">(viem-based)</span>
            </span>
          </li>
        </ul>
      </Section>

      <div className="mt-12 flex flex-wrap items-center gap-3">
        <Link
          href="/memories"
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500"
        >
          Try it
        </Link>
        <a
          href={EXPLORER_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-zinc-800 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
        >
          Arkiv explorer ↗
        </a>
      </div>
    </div>
  );
}

function Section({
  title,
  anchor,
  children,
}: {
  title: string;
  anchor: string;
  children: React.ReactNode;
}) {
  return (
    <section id={anchor} className="mt-10 scroll-mt-20">
      <h2 className="text-xl font-semibold text-zinc-100">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-400">
        {children}
      </div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 font-mono text-[12px] leading-relaxed text-zinc-200">
      <code>{children}</code>
    </pre>
  );
}
