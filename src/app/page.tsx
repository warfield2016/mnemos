"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WalletPanel } from "@/components/WalletPanel";
import { useWallet } from "./providers";
import { listMemories, listConversations } from "@/lib/entities";
import type { Memory, Conversation } from "@/lib/types";
import { PROJECT_ATTRIBUTE_VALUE, EXPLORER_URL } from "@/lib/arkiv";
import { MemoryCard } from "@/components/MemoryCard";

export default function HomePage() {
  const { wallet } = useWallet();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!wallet) {
      setLoaded(true);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [m, c] = await Promise.all([
          listMemories(wallet.address, { limit: 3 }),
          listConversations(wallet.address, { limit: 50 }),
        ]);
        if (cancelled) return;
        setMemories(m);
        setConversations(c);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wallet]);

  return (
    <div>
      <div>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-16 sm:px-6 sm:pt-24 sm:pb-20 lg:grid-cols-[7fr_5fr] lg:gap-20">
          <div>
          <h1 className="text-5xl font-normal leading-[1.04] tracking-tight text-zinc-50 sm:text-7xl">
            AI memory that belongs to you
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
            AI assistants forget you when you switch apps. Mnemos keeps what
            they learn about you on Arkiv, a public data network, under your
            own wallet. Any app that supports it can read your memories. Only
            you can change them.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/memories"
              className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              Open my memories
            </Link>
            <Link
              href="/docs"
              className="rounded-lg border border-zinc-800 px-5 py-2.5 text-sm text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
            >
              Guide for developers
            </Link>
            <a
              href={EXPLORER_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-3 py-2.5 text-sm text-zinc-500 transition hover:text-zinc-300"
            >
              Arkiv explorer ↗
            </a>
          </div>
          </div>
          <ExampleMemory />
        </section>
      </div>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <WalletPanel />
      </section>

      <section className="mx-auto grid max-w-6xl gap-x-12 gap-y-8 px-4 pt-6 pb-24 sm:grid-cols-3 sm:px-6">
        <FeatureCard
          title="Own"
          tag="$creator + $owner"
          body="Each memory records who created it, and that never changes. The owner can delete it or pass it to another wallet."
        />
        <FeatureCard
          title="Search"
          tag={`app = ${PROJECT_ATTRIBUTE_VALUE}`}
          body="Agents can search by topic, importance or date. Memories are public, so don’t store secrets in them."
        />
        <FeatureCard
          title="Expire"
          tag="expires in"
          body="Choose how many days each memory lasts. Arkiv deletes it after that."
        />
      </section>

      {wallet ? (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-semibold text-zinc-100">
              Latest memories
            </h2>
            <Link
              href="/memories"
              className="text-sm text-zinc-400 hover:text-zinc-200"
            >
              View all →
            </Link>
          </div>
          {!loaded ? (
            <p className="mt-4 text-sm text-zinc-500">Loading from Arkiv…</p>
          ) : memories.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
              No memories yet. Go to{" "}
              <Link
                href="/memories"
                className="text-violet-400 hover:underline"
              >
                Memories
              </Link>{" "}
              to write one.
            </div>
          ) : (
            <div className="mt-4 grid gap-3">
              {memories.map((m) => (
                <MemoryCard key={m.entityKey} memory={m} />
              ))}
            </div>
          )}
          {conversations.length > 0 ? (
            <p className="mt-4 text-xs text-zinc-500">
              You own {conversations.length} conversation
              {conversations.length === 1 ? "" : "s"} on Arkiv.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

/** One record, with the same fields an agent writes. The text matches the sample in the integration guide. */
function ExampleMemory() {
  const fields = [
    ["agent", "gpt"],
    ["topic", "preferences"],
    ["importance", "80 of 100"],
    ["expires in", "30 days"],
  ];
  return (
    <figure className="border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
      <blockquote className="font-serif text-2xl leading-snug text-zinc-100">
        User prefers TypeScript over Python for backend work.
      </blockquote>
      <dl className="mt-7 text-sm">
        {fields.map(([name, value]) => (
          <div
            key={name}
            className="flex justify-between border-t border-zinc-800 py-2.5"
          >
            <dt className="text-zinc-500">{name}</dt>
            <dd className="text-zinc-200">{value}</dd>
          </div>
        ))}
      </dl>
      <figcaption className="border-t border-zinc-800 pt-4 text-sm text-zinc-500">
        An example. The record belongs to the user&apos;s wallet.
      </figcaption>
    </figure>
  );
}

function FeatureCard({
  title,
  tag,
  body,
}: {
  title: string;
  tag: string;
  body: string;
}) {
  return (
    <div className="border-t border-zinc-700 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-2xl font-medium text-zinc-100">{title}</h3>
        <code className="rounded bg-zinc-900 px-2 py-1 font-mono text-xs text-violet-300">
          {tag}
        </code>
      </div>
      <p className="mt-3 text-base leading-relaxed text-zinc-400">{body}</p>
    </div>
  );
}
