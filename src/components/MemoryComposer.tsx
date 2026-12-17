"use client";

import { useRef, useState } from "react";
import type { Hex } from "viem";
import { useToast, useWallet } from "@/app/providers";
import { createMemory } from "@/lib/entities";
import { KNOWN_AGENTS, TOPIC_SUGGESTIONS, type Conversation } from "@/lib/types";
import { explorerTxUrl } from "@/lib/arkiv";
import { MAX_DAYS } from "@/lib/schema";

type Props = {
  conversations: Conversation[];
  preselectedConversation?: Hex | null;
  onCreated: () => void;
};

export function MemoryComposer({
  conversations,
  preselectedConversation,
  onCreated,
}: Props) {
  const { wallet } = useWallet();
  const { push } = useToast();

  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState<string>(TOPIC_SUGGESTIONS[0]);
  const [agent, setAgent] = useState<string>("gpt");
  const [importance, setImportance] = useState(50);
  const [tagsRaw, setTagsRaw] = useState("");
  const [conversationKey, setConversationKey] = useState<string>(
    preselectedConversation ?? "",
  );
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [submitting, setSubmitting] = useState(false);
  // Synchronous lock so a double-click before React re-renders can't fire
  // two createEntity calls and drain the wallet.
  const inFlight = useRef(false);

  if (!wallet) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!wallet) return;
    if (inFlight.current) return;
    if (!content.trim()) {
      push({ kind: "error", message: "Memory content can't be empty." });
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const tags = tagsRaw
        .split(/[,\s]+/)
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean);

      const { txHash } = await createMemory(wallet.privateKey, {
        content: content.trim(),
        topic: topic.trim() || "general",
        agent,
        importance,
        conversationKey: conversationKey ? (conversationKey as Hex) : null,
        tags,
        expiresInDays,
      });

      push({
        kind: "success",
        message: "Memory written to Arkiv.",
        link: { label: "View tx", href: explorerTxUrl(txHash) },
      });

      setContent("");
      setTagsRaw("");
      setOpen(false);
      onCreated();
    } catch (err) {
      console.error(err);
      push({
        kind: "error",
        message: err instanceof Error ? err.message : "Failed to write memory.",
      });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-4 py-3 text-sm text-zinc-400 transition hover:border-violet-700 hover:bg-zinc-950 hover:text-zinc-200"
      >
        <span>+ Write a memory</span>
        <span className="font-mono text-[11px] text-zinc-600">
          saved on Arkiv, visible to everyone
        </span>
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
    >
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={4}
        placeholder="What should the agent remember?"
        className="w-full resize-y rounded-md border border-zinc-800 bg-black px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
      />

      <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        <Field label="Topic">
          <input
            list="topic-suggestions"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
          />
          <datalist id="topic-suggestions">
            {TOPIC_SUGGESTIONS.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>

        <Field label="Agent">
          <select
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
          >
            {KNOWN_AGENTS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>

        <Field label={`Importance · ${importance}`}>
          <input
            type="range"
            min={0}
            max={100}
            value={importance}
            onChange={(e) => setImportance(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
        </Field>

        <Field label={`Expires in ${expiresInDays}d`}>
          <input
            type="range"
            min={1}
            max={MAX_DAYS}
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
        </Field>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Tags (space- or comma-separated)">
          <input
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="#typescript #backend"
            className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
          />
        </Field>

        <Field label="Conversation (optional)">
          <select
            value={conversationKey}
            onChange={(e) => setConversationKey(e.target.value)}
            className="w-full rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
          >
            <option value="">None</option>
            {conversations.map((c) => (
              <option key={c.entityKey} value={c.entityKey}>
                {c.title} ({c.agent})
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md border border-zinc-800 px-3 py-1.5 text-sm text-zinc-300 transition hover:bg-zinc-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-violet-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
        >
          {submitting ? "Writing to Arkiv…" : "Write memory"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-zinc-500">
        {label}
      </span>
      {children}
    </label>
  );
}
