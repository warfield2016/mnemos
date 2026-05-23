"use client";

import Link from "next/link";
import type { Conversation } from "@/lib/types";
import { explorerEntityUrl } from "@/lib/arkiv";
import { relativeTime, truncateHex } from "@/lib/format";

export function ConversationCard({
  conversation,
}: {
  conversation: Conversation;
}) {
  return (
    <Link
      href={`/memories?conversation=${conversation.entityKey}`}
      className="group block rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 transition hover:border-zinc-700"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-medium text-zinc-100">
            {conversation.title || "Untitled conversation"}
          </h3>
          {conversation.summary ? (
            <p className="mt-1 line-clamp-2 text-sm text-zinc-400">
              {conversation.summary}
            </p>
          ) : null}
        </div>
        <span className="shrink-0 rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
          {conversation.agent}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-900 pt-3 font-mono text-[11px] text-zinc-500">
        <span>created {relativeTime(conversation.createdAt)}</span>
        <span className="ml-auto">
          <a
            href={explorerEntityUrl(conversation.entityKey)}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="hover:text-zinc-200"
          >
            {truncateHex(conversation.entityKey)} ↗
          </a>
        </span>
      </div>
    </Link>
  );
}
