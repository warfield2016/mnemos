"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/app/providers";
import { truncateHex, formatGlm } from "@/lib/format";
import { FAUCET_URL } from "@/lib/arkiv";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/memories", label: "Memories" },
  { href: "/conversations", label: "Conversations" },
  { href: "/docs", label: "For agents" },
];

export function TopBar() {
  const { wallet, balance } = useWallet();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/60 bg-black/70 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo />
            <span className="font-semibold tracking-tight text-zinc-100">
              Mnemos
            </span>
            <span className="hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-wider text-zinc-500 lg:inline">
              · agent memory on arkiv
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-zinc-800/60 text-zinc-100"
                      : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {wallet ? (
            <>
              <a
                href={FAUCET_URL}
                target="_blank"
                rel="noreferrer"
                className="hidden whitespace-nowrap rounded-md border border-zinc-800 px-2.5 py-1.5 font-mono text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 sm:inline-block"
              >
                {balance !== null ? `${formatGlm(balance)} GLM` : "— GLM"}
                <span className="ml-2 text-zinc-500">faucet ↗</span>
              </a>
              <div className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-300">
                {truncateHex(wallet.address)}
              </div>
            </>
          ) : (
            <span className="rounded-md border border-zinc-800 px-2.5 py-1.5 font-mono text-xs text-zinc-500">
              no wallet
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="9" stroke="#a78bfa" strokeWidth="1.5" />
      <circle cx="11" cy="11" r="4" fill="#8b5cf6" />
      <circle cx="11" cy="3" r="1.5" fill="#a78bfa" />
      <circle cx="11" cy="19" r="1.5" fill="#a78bfa" />
      <circle cx="3" cy="11" r="1.5" fill="#a78bfa" />
      <circle cx="19" cy="11" r="1.5" fill="#a78bfa" />
    </svg>
  );
}
