"use client";

import { useState } from "react";
import type { Memory } from "@/lib/types";
import { explorerEntityUrl, explorerAddressUrl } from "@/lib/arkiv";
import { relativeTime, truncateHex } from "@/lib/format";

const ZERO_ADDR = "0x0000000000000000000000000000000000000000";

type Props = {
  memory: Memory;
  onDelete?: (key: Memory["entityKey"]) => Promise<void>;
  isOwner?: boolean;
};

function isRealAddress(addr: string): boolean {
  return addr.length === 42 && addr.toLowerCase() !== ZERO_ADDR;
}

export function MemoryCard({ memory, onDelete, isOwner }: Props) {
  const [deleting, setDeleting] = useState(false);
  const importanceColor =
    memory.importance >= 80
      ? "bg-violet-500/20 text-violet-200"
      : memory.importance >= 50
        ? "bg-sky-500/20 text-sky-200"
        : "bg-zinc-700/40 text-zinc-300";

  return (
    <article className="group rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 transition hover:border-zinc-700">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-300">
            {memory.topic}
          </span>
          <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
            {memory.agent}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${importanceColor}`}
            title={`Importance: ${memory.importance} / 100`}
          >
            ★ {memory.importance}
          </span>
        </div>
        <span className="text-xs text-zinc-500">
          {relativeTime(memory.createdAt)}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">
        {memory.content}
      </p>

      {memory.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1">
          {memory.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-900 pt-3 font-mono text-[11px] text-zinc-500">
        <a
          href={explorerEntityUrl(memory.entityKey)}
          target="_blank"
          rel="noreferrer"
          className="hover:text-zinc-200"
          title="Open on Arkiv explorer"
        >
          entity {truncateHex(memory.entityKey)} ↗
        </a>
        <span>
          $creator{" "}
          {isRealAddress(memory.creator) ? (
            <a
              href={explorerAddressUrl(memory.creator)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-200"
              title="Set once at creation; cannot change"
            >
              {truncateHex(memory.creator)}
            </a>
          ) : (
            <span className="text-zinc-600">unknown</span>
          )}
        </span>
        <span>
          $owner{" "}
          {isRealAddress(memory.owner) ? (
            <a
              href={explorerAddressUrl(memory.owner)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-200"
              title="Current owner; can be transferred or burned"
            >
              {truncateHex(memory.owner)}
            </a>
          ) : (
            <span className="text-zinc-600">unknown</span>
          )}
        </span>
        {memory.source ? <span>via {memory.source}</span> : null}

        {isOwner && onDelete ? (
          <button
            onClick={async () => {
              if (
                !confirm(
                  "Delete this memory? Writes a delete transaction to Arkiv.",
                )
              )
                return;
              setDeleting(true);
              try {
                await onDelete(memory.entityKey);
              } finally {
                setDeleting(false);
              }
            }}
            disabled={deleting}
            className="ml-auto rounded border border-rose-900/60 px-2 py-0.5 text-[11px] text-rose-300 transition hover:border-rose-700 hover:bg-rose-950 disabled:opacity-50"
          >
            {deleting ? "deleting…" : "delete"}
          </button>
        ) : null}
      </div>
    </article>
  );
}
