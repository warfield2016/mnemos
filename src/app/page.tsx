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
    <div className="bg-mnemos-grid">
      <div className="bg-radial-violet">
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-400">
            arkiv · ai theme
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
            Agent memory you
            <br className="hidden sm:block" /> actually own.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-400">
            Mnemos is a wallet-owned memory layer for AI agents. Your memories
            live on Arkiv as queryable entities — readable by any client,
            mutable only by you. Sign out of one app, sign into another, and
            your context follows you. Not the platform&apos;s.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/memories"
              className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-900/30 transition hover:bg-violet-500"
            >
              Open the memory store
            </Link>
            <Link
              href="/docs"
              className="rounded-lg border border-zinc-800 px-5 py-2.5 text-sm text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
            >
              How agents integrate
            </Link>
            <a
              href={EXPLORER_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-3 py-2.5 text-sm text-zinc-500 transition hover:text-zinc-300"
            >
              View on explorer ↗
            </a>
          </div>
        </section>
      </div>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <WalletPanel />
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-16 sm:grid-cols-3 sm:px-6">
        <FeatureCard
          title="Own"
          tag="$creator + $owner"
          body="Every memory carries a creator (immutable, tamper-proof attribution) and an owner (mutable — you can transfer or burn it). No platform sits between you and your data."
        />
        <FeatureCard
          title="Query"
          tag={`app = ${PROJECT_ATTRIBUTE_VALUE}`}
          body="Memories are indexed by topic, agent, importance, and time. Any Mnemos-compatible client can pull yours from Arkiv — including the AI agents you ask to use them."
        />
        <FeatureCard
          title="Expire"
          tag="expiresIn"
          body="Set a lifetime per memory. After it, Arkiv garbage-collects the entity automatically. A privacy property the platform layer can't break."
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
              No memories yet. Head to{" "}
              <Link
                href="/memories"
                className="text-violet-400 hover:underline"
              >
                Memories
              </Link>{" "}
              and write your first.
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
              {conversations.length === 1 ? "" : "s"} on Braga.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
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
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
        <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-violet-300">
          {tag}
        </code>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">{body}</p>
    </div>
  );
}
