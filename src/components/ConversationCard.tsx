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
  // Card uses the "overlay link" pattern so the explorer anchor inside
  // it isn't a nested <a> (which would fail React hydration). The outer
  // <Link> sits on top of the card with absolute positioning; the
  // explorer link bumps itself above it with z-10 + pointer-events-auto.
  return (
    <div className="group relative rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 transition hover:border-zinc-700">
      <Link
        href={`/memories?conversation=${conversation.entityKey}`}
        aria-label={`Open conversation: ${conversation.title || "Untitled"}`}
        className="absolute inset-0 z-0 rounded-lg"
      />

      <div className="pointer-events-none relative z-10">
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
          <span className="pointer-events-auto ml-auto">
            <a
              href={explorerEntityUrl(conversation.entityKey)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-200"
            >
              {truncateHex(conversation.entityKey)} ↗
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}
