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
        Mnemos is a <strong>schema</strong> over Arkiv, not a service. Any
        agent that follows the attribute convention can read and write a
        user&apos;s memory store. The user holds the key, so the user
        controls the data.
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
          A <code>memory</code> stores its parent conversation&apos;s entity
          key under the <code>conversation</code> attribute. Arkiv has no
          JOINs; shared attributes are the only relationship mechanism.
        </p>
      </Section>

      <Section title="2. Reading memories" anchor="read">
        <p>
          Reads are anonymous. Filter on{" "}
          <code>{PROJECT_ATTRIBUTE} = {PROJECT_ATTRIBUTE_VALUE}</code> and the
          user&apos;s address to scope a query to their data.
        </p>
        <Code>{READ_SAMPLE}</Code>
      </Section>

      <Section title="3. Writing a memory" anchor="write">
        <p>
          Writes are signed by the user&apos;s wallet. The default UI
          generates the key in the browser and holds it in{" "}
          <code>localStorage</code>. An agent integration would hold a
          delegated session key (not in v1).
        </p>
        <Code>{WRITE_SAMPLE}</Code>
        <p>
          Numeric attributes (<code>importance</code>, <code>createdAt</code>,{" "}
          <code>messageCount</code>) get range queries; strings get equality
          only. Pick the type up front.
        </p>
      </Section>

      <Section title="4. Recall before generating" anchor="recall">
        <p>
          Agent loop: recall before sampling, splice the results into the
          prompt, write new memories after. Importance + topic + recency is
          enough retrieval for v1; no embeddings.
        </p>
        <Code>{RECALL_SAMPLE}</Code>
      </Section>

      <Section title="5. What you get" anchor="why">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Memories are not in a vendor database. Anything that knows the
            schema can read them.
          </li>
          <li>
            <code className="font-mono">$creator</code> is immutable, so you
            can always prove which agent wrote a memory.
          </li>
          <li>
            <code className="font-mono">$owner</code> is mutable. A memory can
            be transferred to another wallet or burned.
          </li>
          <li>
            Use a short <code className="font-mono">expiresIn</code> for
            sensitive context, longer for stable preferences. Arkiv
            garbage-collects when the time is up.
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
