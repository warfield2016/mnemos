"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Hex } from "viem";
import { WalletPanel } from "@/components/WalletPanel";
import { MemoryComposer } from "@/components/MemoryComposer";
import { MemoryCard } from "@/components/MemoryCard";
import { useWallet, useToast } from "@/app/providers";
import {
  deleteEntity,
  listConversations,
  listMemories,
} from "@/lib/entities";
import type { Memory, Conversation } from "@/lib/types";
import { KNOWN_AGENTS } from "@/lib/types";
import { TOPIC_SUGGESTIONS } from "@/lib/types";
import { explorerTxUrl } from "@/lib/arkiv";

type Filters = {
  topic: string;
  agent: string;
  minImportance: number;
  sinceMs: number | null;
  conversation: Hex | null;
};

const TIME_RANGES = [
  { label: "All time", value: null },
  { label: "Past 24h", value: 24 * 60 * 60 * 1000 },
  { label: "Past 7d", value: 7 * 24 * 60 * 60 * 1000 },
  { label: "Past 30d", value: 30 * 24 * 60 * 60 * 1000 },
];

export default function MemoriesPage() {
  // useSearchParams needs a Suspense boundary in Next.js 16 to keep the rest
  // of the route able to render statically.
  return (
    <Suspense fallback={null}>
      <MemoriesInner />
    </Suspense>
  );
}

function MemoriesInner() {
  const { wallet } = useWallet();
  const { push } = useToast();
  const searchParams = useSearchParams();
  const conversationParam = searchParams.get("conversation") as Hex | null;

  const [memories, setMemories] = useState<Memory[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    topic: "",
    agent: "",
    minImportance: 0,
    sinceMs: null,
    conversation: conversationParam ?? null,
  });

  useEffect(() => {
    if (conversationParam) {
      setFilters((f) => ({ ...f, conversation: conversationParam }));
    }
  }, [conversationParam]);

  const load = useCallback(
    async (signal: { cancelled: boolean }) => {
      if (!wallet) return;
      setLoading(true);
      try {
        const [m, c] = await Promise.all([
          listMemories(wallet.address, {
            topic: filters.topic || undefined,
            agent: filters.agent || undefined,
            minImportance:
              filters.minImportance > 0 ? filters.minImportance : undefined,
            sinceMs:
              filters.sinceMs !== null
                ? Date.now() - filters.sinceMs
                : undefined,
            conversationKey: filters.conversation ?? undefined,
            limit: 100,
          }),
          listConversations(wallet.address, { limit: 200 }),
        ]);
        if (signal.cancelled) return;
        setMemories(m);
        setConversations(c);
      } catch (err) {
        if (signal.cancelled) return;
        console.error(err);
        push({
          kind: "error",
          message:
            err instanceof Error
              ? err.message
              : "Failed to load memories from Arkiv.",
        });
      } finally {
        if (!signal.cancelled) setLoading(false);
      }
    },
    [wallet, filters, push],
  );

  useEffect(() => {
    const signal = { cancelled: false };
    load(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [load]);

  const reload = useCallback(() => {
    const signal = { cancelled: false };
    load(signal);
  }, [load]);

  const activeConversation = useMemo(
    () =>
      filters.conversation
        ? conversations.find((c) => c.entityKey === filters.conversation)
        : null,
    [filters.conversation, conversations],
  );

  async function onDelete(entityKey: Hex) {
    if (!wallet) return;
    try {
      const { txHash } = await deleteEntity(wallet.privateKey, entityKey);
      push({
        kind: "success",
        message: "Memory deleted from Arkiv.",
        link: { label: "View tx", href: explorerTxUrl(txHash) },
      });
      setMemories((m) => m.filter((x) => x.entityKey !== entityKey));
    } catch (err) {
      push({
        kind: "error",
        message: err instanceof Error ? err.message : "Failed to delete.",
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {!wallet ? (
        <>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-100">
            Memories
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in or generate a wallet to read and write memories.
          </p>
          <div className="mt-6">
            <WalletPanel />
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-zinc-100">
                {activeConversation
                  ? `Memories in “${activeConversation.title}”`
                  : "Memories"}
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                {memories.length} memor{memories.length === 1 ? "y" : "ies"}{" "}
                {loading ? "loading…" : "on Arkiv"}
                {activeConversation
                  ? ` · agent: ${activeConversation.agent}`
                  : ""}
              </p>
            </div>
            {filters.conversation ? (
              <button
                onClick={() =>
                  setFilters((f) => ({ ...f, conversation: null }))
                }
                className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
              >
                Clear conversation filter
              </button>
            ) : null}
          </div>

          <div className="mt-6 space-y-3">
            <MemoryComposer
              conversations={conversations}
              preselectedConversation={filters.conversation}
              onCreated={reload}
            />

            <FilterBar filters={filters} setFilters={setFilters} />

            {loading && memories.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
                Querying Arkiv…
              </p>
            ) : memories.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
                No memories match these filters. Try widening them, or write
                one above.
              </p>
            ) : (
              <div className="grid gap-3">
                {memories.map((m) => (
                  <MemoryCard
                    key={m.entityKey}
                    memory={m}
                    isOwner={
                      m.owner.toLowerCase() === wallet.address.toLowerCase()
                    }
                    onDelete={onDelete}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function FilterBar({
  filters,
  setFilters,
}: {
  filters: Filters;
  setFilters: (
    update: Filters | ((prev: Filters) => Filters),
  ) => void;
}) {
  return (
    <div className="grid gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 sm:grid-cols-2 md:grid-cols-4">
      <FilterField label="Topic">
        <select
          value={filters.topic}
          onChange={(e) =>
            setFilters((f) => ({ ...f, topic: e.target.value }))
          }
          className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
        >
          <option value="">Any topic</option>
          {TOPIC_SUGGESTIONS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </FilterField>
      <FilterField label="Agent">
        <select
          value={filters.agent}
          onChange={(e) =>
            setFilters((f) => ({ ...f, agent: e.target.value }))
          }
          className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
        >
          <option value="">Any agent</option>
          {KNOWN_AGENTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </FilterField>
      <FilterField label="Recency">
        <select
          value={filters.sinceMs ?? ""}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              sinceMs: e.target.value ? Number(e.target.value) : null,
            }))
          }
          className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
        >
          {TIME_RANGES.map((r) => (
            <option key={r.label} value={r.value ?? ""}>
              {r.label}
            </option>
          ))}
        </select>
      </FilterField>
      <FilterField label={`Min importance · ${filters.minImportance}`}>
        <input
          type="range"
          min={0}
          max={100}
          step={10}
          value={filters.minImportance}
          onChange={(e) =>
            setFilters((f) => ({ ...f, minImportance: Number(e.target.value) }))
          }
          className="w-full accent-violet-500"
        />
      </FilterField>
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-zinc-500">
        {label}
      </span>
      {children}
    </label>
  );
}
