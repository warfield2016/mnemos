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
  { href: "/docs", label: "Developers" },
];

export function TopBar() {
  const { wallet, balance } = useWallet();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/60 bg-black/70 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo />
            <span className="font-serif text-xl font-medium text-zinc-100">
              Mnemos
            </span>
          </Link>
          <NavLinks className="hidden gap-1 md:flex" />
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
                {balance !== null ? `${formatGlm(balance)} GLM` : "GLM"}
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
      <NavLinks className="flex justify-between px-1 pb-2 md:hidden" />
    </header>
  );
}

function NavLinks({ className }: { className: string }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {NAV.map(({ href, label }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-sm transition ${
              active
                ? "bg-zinc-800/60 text-zinc-100"
                : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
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
      <circle cx="11" cy="11" r="9" stroke="#1a6a78" strokeWidth="1.5" />
      <circle cx="11" cy="11" r="4" fill="#0f4c57" />
      <circle cx="11" cy="3" r="1.5" fill="#1a6a78" />
      <circle cx="11" cy="19" r="1.5" fill="#1a6a78" />
      <circle cx="3" cy="11" r="1.5" fill="#1a6a78" />
      <circle cx="19" cy="11" r="1.5" fill="#1a6a78" />
    </svg>
  );
}
