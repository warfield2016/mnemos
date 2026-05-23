import Link from "next/link";
import {
  EXPLORER_URL,
  FAUCET_URL,
  PROJECT_ATTRIBUTE,
  PROJECT_ATTRIBUTE_VALUE,
} from "@/lib/arkiv";

export const metadata = {
  title: "Mnemos — How agents integrate",
  description:
    "Integration guide: how an AI agent reads and writes memories on Arkiv via the Mnemos schema.",
};

const READ_SAMPLE = `import { createPublicClient, http } from "@arkiv-network/sdk";
import { braga } from "@arkiv-network/sdk/chains";
import { eq, gte } from "@arkiv-network/sdk/query";

const client = createPublicClient({ chain: braga, transport: http() });

const result = await client
  .buildQuery()
  .where([
    eq("${PROJECT_ATTRIBUTE}", "${PROJECT_ATTRIBUTE_VALUE}"),
    eq("kind", "memory"),
    eq("topic", "preferences"),
    gte("importance", 50),
  ])
  .ownedBy(userAddress)        // the user's wallet
  .withAttributes(true)
  .withPayload(true)
  .orderBy("createdAt", "number", "desc")
  .limit(20)
  .fetch();

for (const entity of result.entities) {
  const memory = entity.toJson();
  console.log(memory.content);
}`;

const WRITE_SAMPLE = `import { createWalletClient, http, jsonToPayload, ExpirationTime } from "@arkiv-network/sdk";
import { braga } from "@arkiv-network/sdk/chains";
import { privateKeyToAccount } from "@arkiv-network/sdk/accounts";

const client = createWalletClient({
  chain: braga,
  transport: http(),
  account: privateKeyToAccount(userPrivateKey),
});

const { entityKey, txHash } = await client.createEntity({
  payload: jsonToPayload({
    content: "User prefers TypeScript over Python for backend work.",
    tags: ["typescript", "backend"],
    source: "claude-sonnet-4-6",
  }),
  attributes: [
    { key: "${PROJECT_ATTRIBUTE}", value: "${PROJECT_ATTRIBUTE_VALUE}" },
    { key: "kind", value: "memory" },
    { key: "agent", value: "claude" },
    { key: "topic", value: "preferences" },
    { key: "importance", value: 80 },          // numeric → range-queryable
    { key: "createdAt", value: Date.now() },   // numeric → range-queryable
    { key: "conversation", value: conversationKey },
  ],
  contentType: "application/json",
  expiresIn: ExpirationTime.fromDays(30),
});`;

const RECALL_SAMPLE = `// Pseudocode for an agent's "recall before generating" step
async function recall(userAddress: \`0x\${string}\`, topic: string) {
  const result = await mnemos
    .buildQuery()
    .where([
      eq("${PROJECT_ATTRIBUTE}", "${PROJECT_ATTRIBUTE_VALUE}"),
      eq("kind", "memory"),
      eq("topic", topic),
    ])
    .ownedBy(userAddress)
    .withPayload(true)
    .orderBy("importance", "number", "desc")
    .limit(10)
    .fetch();

  return result.entities.map((e) => e.toJson().content);
}

// In the agent loop:
const userContext = await recall(userAddress, "preferences");
const prompt = \`User preferences from prior sessions:\n\${userContext.join("\n")}\`;`;

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-400">
        integration guide
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-100">
        How agents integrate with Mnemos
      </h1>
      <p className="mt-4 text-base leading-relaxed text-zinc-400">
        Mnemos isn&apos;t a service. It&apos;s a <strong>schema</strong> over
        Arkiv. Any AI agent — Claude, GPT, a local Llama, your custom one — can
        read and write to a user&apos;s memory store by following the same
        attribute convention. The user controls their data because they
        control the key.
      </p>

      <Section title="1. The schema" anchor="schema">
        <p>
          Every Mnemos entity carries the project attribute and a kind
          discriminator:
        </p>
        <Code>{`{
  attributes: [
    { key: "${PROJECT_ATTRIBUTE}", value: "${PROJECT_ATTRIBUTE_VALUE}" },  // project namespace
    { key: "kind", value: "memory" | "conversation" },
    ...
  ],
  payload: <JSON>,
  contentType: "application/json",
  expiresIn: <seconds>,
}`}</Code>
        <p>
          A <code>memory</code> always references its parent{" "}
          <code>conversation</code> by storing the conversation&apos;s entity
          key under the <code>conversation</code> attribute. That shared key is
          how Arkiv relationships work — no JOINs, just attribute equality.
        </p>
      </Section>

      <Section title="2. Reading memories" anchor="read">
        <p>
          Reads are anonymous — no key needed. Filter on{" "}
          <code>{PROJECT_ATTRIBUTE} = {PROJECT_ATTRIBUTE_VALUE}</code> and the
          user&apos;s address to scope queries to their data inside our app.
        </p>
        <Code>{READ_SAMPLE}</Code>
      </Section>

      <Section title="3. Writing a memory" anchor="write">
        <p>
          Writes are signed by the user&apos;s wallet. In Mnemos&apos;s default
          UI, the key is generated in the browser and held in{" "}
          <code>localStorage</code>. In an agent integration, the agent might
          hold a session key the user delegates to (out of scope for v1).
        </p>
        <Code>{WRITE_SAMPLE}</Code>
        <p>
          Numeric attributes (<code>importance</code>, <code>createdAt</code>,{" "}
          <code>messageCount</code>) get range queries. String attributes get
          equality only — this matters when you design new attribute keys.
        </p>
      </Section>

      <Section title="4. Recall before generating" anchor="recall">
        <p>
          The intended agent loop: recall relevant memories before sampling,
          weave them into the prompt, write new ones after. Importance + topic
          + recency give you a cheap, deterministic retrieval — no embeddings
          required for v1.
        </p>
        <Code>{RECALL_SAMPLE}</Code>
      </Section>

      <Section title="5. Why this matters" anchor="why">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Portability.</strong> Your memories aren&apos;t in one
            vendor&apos;s database. Any client that knows the Mnemos schema
            can read them.
          </li>
          <li>
            <strong>Attribution.</strong>{" "}
            <code className="font-mono">$creator</code> is immutable. You can
            prove which agent wrote which memory, forever.
          </li>
          <li>
            <strong>Ownership transfer.</strong>{" "}
            <code className="font-mono">$owner</code> is mutable. A memory can
            be handed to another wallet or burned — the user&apos;s decision,
            not the platform&apos;s.
          </li>
          <li>
            <strong>Expiry as policy.</strong> Set{" "}
            <code className="font-mono">expiresIn</code> short for sensitive
            context, long for stable preferences. Arkiv garbage-collects
            automatically.
          </li>
        </ul>
      </Section>

      <Section title="Network details" anchor="network">
        <ul className="space-y-1 font-mono text-xs text-zinc-400">
          <li>
            chain: <span className="text-zinc-200">Braga</span> (testnet, id{" "}
            <span className="text-zinc-200">60138453102</span>)
          </li>
          <li>
            rpc:{" "}
            <span className="text-zinc-200">
              https://braga.hoodi.arkiv.network/rpc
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
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-900/30 transition hover:bg-violet-500"
        >
          Try it →
        </Link>
        <a
          href={EXPLORER_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-zinc-800 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
        >
          Explore on chain ↗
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
