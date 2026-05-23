"use client";

import { useCallback, useEffect, useState } from "react";
import { WalletPanel } from "@/components/WalletPanel";
import { ConversationComposer } from "@/components/ConversationComposer";
import { ConversationCard } from "@/components/ConversationCard";
import { useWallet, useToast } from "@/app/providers";
import { listConversations } from "@/lib/entities";
import type { Conversation } from "@/lib/types";

export default function ConversationsPage() {
  const { wallet } = useWallet();
  const { push } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!wallet) return;
    setLoading(true);
    try {
      const c = await listConversations(wallet.address, { limit: 100 });
      setConversations(c);
    } catch (err) {
      console.error(err);
      push({
        kind: "error",
        message:
          err instanceof Error ? err.message : "Failed to load conversations.",
      });
    } finally {
      setLoading(false);
    }
  }, [wallet, push]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {!wallet ? (
        <>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-100">
            Conversations
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in or generate a wallet to read and write conversations.
          </p>
          <div className="mt-6">
            <WalletPanel />
          </div>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-100">
            Conversations
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Group memories under a conversation so a future agent can replay
            the context. A conversation is a regular Arkiv entity — its key
            becomes a foreign-key-style link from each memory.
          </p>

          <div className="mt-6 space-y-3">
            <ConversationComposer onCreated={load} />

            {loading && conversations.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
                Querying Arkiv…
              </p>
            ) : conversations.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
                No conversations yet. Create one above.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {conversations.map((c) => (
                  <ConversationCard key={c.entityKey} conversation={c} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
