"use client";

import { useRef, useState } from "react";
import { useToast, useWallet } from "@/app/providers";
import { createConversation } from "@/lib/entities";
import { KNOWN_AGENTS } from "@/lib/types";
import { explorerTxUrl } from "@/lib/arkiv";

export function ConversationComposer({ onCreated }: { onCreated: () => void }) {
  const { wallet } = useWallet();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [agent, setAgent] = useState("claude");
  const [summary, setSummary] = useState("");
  const [expiresInDays, setExpiresInDays] = useState(90);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  if (!wallet) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!wallet) return;
    if (inFlight.current) return;
    if (!title.trim()) {
      push({ kind: "error", message: "Conversation title can't be empty." });
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    try {
      const { txHash } = await createConversation(wallet.privateKey, {
        title: title.trim(),
        agent,
        summary: summary.trim() || undefined,
        expiresInDays,
      });
      push({
        kind: "success",
        message: "Conversation created on Arkiv.",
        link: { label: "View tx", href: explorerTxUrl(txHash) },
      });
      setTitle("");
      setSummary("");
      setOpen(false);
      onCreated();
    } catch (err) {
      console.error(err);
      push({
        kind: "error",
        message:
          err instanceof Error ? err.message : "Failed to create conversation.",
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
        <span>+ New conversation</span>
        <span className="font-mono text-[11px] text-zinc-600">
          stored on arkiv as kind=conversation
        </span>
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="sm:col-span-2 flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            Title
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Mnemos planning session"
            className="rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            Agent
          </span>
          <select
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            className="rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
          >
            {KNOWN_AGENTS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="mt-3 flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
          Summary (optional)
        </span>
        <textarea
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="What is this conversation about?"
          className="rounded-md border border-zinc-800 bg-black px-2 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
        />
      </label>

      <label className="mt-3 flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
          Expires in {expiresInDays}d (auto garbage-collected by Arkiv)
        </span>
        <input
          type="range"
          min={1}
          max={365}
          value={expiresInDays}
          onChange={(e) => setExpiresInDays(Number(e.target.value))}
          className="accent-violet-500"
        />
      </label>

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
          {submitting ? "Writing…" : "Create"}
        </button>
      </div>
    </form>
  );
}
