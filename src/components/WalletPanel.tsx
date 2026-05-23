"use client";

import { useEffect, useState } from "react";
import { useWallet, useToast } from "@/app/providers";
import { exportWalletAsJson } from "@/lib/wallet";
import {
  EXPLORER_URL,
  FAUCET_URL,
  explorerAddressUrl,
} from "@/lib/arkiv";
import { truncateHex, formatGlm } from "@/lib/format";

const REVEAL_TIMEOUT_MS = 30_000;
const CLIPBOARD_CLEAR_MS = 15_000;

export function WalletPanel() {
  const { wallet, balance, generate, importPrivateKey, signOut } = useWallet();
  const { push } = useToast();
  const [importValue, setImportValue] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [showKey, setShowKey] = useState(false);

  // Auto-hide the revealed key after a short window so an idle screen
  // doesn't keep it on display.
  useEffect(() => {
    if (!showKey) return;
    const t = setTimeout(() => setShowKey(false), REVEAL_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [showKey]);

  if (!wallet) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-950 to-black p-6">
        <h2 className="text-lg font-semibold text-zinc-100">
          Generate a wallet to begin
        </h2>
        <p className="mt-2 max-w-xl text-sm text-zinc-400">
          A keypair is generated in your browser. The private key stays here;
          there is no server. You can export it any time and read your
          memories from another client.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => {
              generate();
              push({
                kind: "success",
                message:
                  "Wallet generated. Top it up from the Braga faucet to start writing memories.",
                link: { label: "Open faucet", href: FAUCET_URL },
              });
            }}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-900/30 transition hover:bg-violet-500"
          >
            Generate new wallet
          </button>
          <button
            onClick={() => setShowImport((v) => !v)}
            className="rounded-lg border border-zinc-800 px-4 py-2 text-sm text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            Import private key
          </button>
        </div>
        {showImport ? (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                importPrivateKey(importValue);
                setImportValue("");
                setShowImport(false);
                push({ kind: "success", message: "Wallet imported." });
              } catch {
                // Static message: never echo user input back into the toast.
                push({
                  kind: "error",
                  message: "Invalid private key format.",
                });
              }
            }}
          >
            <input
              type="password"
              value={importValue}
              onChange={(e) => setImportValue(e.target.value)}
              placeholder="0x… (64 hex characters)"
              className="flex-1 rounded-md border border-zinc-800 bg-black px-3 py-2 font-mono text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-500"
            >
              Import
            </button>
          </form>
        ) : null}
      </div>
    );
  }

  async function copyKey() {
    if (!wallet) return;
    try {
      await navigator.clipboard.writeText(wallet.privateKey);
      push({
        kind: "info",
        message: `Key copied. Clipboard will clear in ${
          CLIPBOARD_CLEAR_MS / 1000
        }s.`,
      });
      setTimeout(() => {
        // Best-effort wipe. Browsers may block this if focus has moved away.
        navigator.clipboard.writeText("").catch(() => {});
      }, CLIPBOARD_CLEAR_MS);
    } catch {
      push({ kind: "error", message: "Clipboard write was blocked." });
    }
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-950 to-black p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-100">Your wallet</h2>
            <span className="rounded-full bg-violet-900/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-violet-300">
              braga testnet
            </span>
          </div>
          <a
            href={explorerAddressUrl(wallet.address)}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block font-mono text-sm text-zinc-200 underline-offset-4 hover:underline"
          >
            {wallet.address}
          </a>
          <p className="mt-1 text-xs text-zinc-500">
            Balance:{" "}
            <span className="font-mono text-zinc-300">
              {balance !== null ? `${formatGlm(balance)} GLM` : "loading…"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={FAUCET_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            Get test GLM ↗
          </a>
          <a
            href={EXPLORER_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            Explorer ↗
          </a>
          <button
            onClick={() => {
              const json = exportWalletAsJson(wallet);
              const blob = new Blob([json], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `mnemos-wallet-${truncateHex(wallet.address, 4, 4)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              push({
                kind: "info",
                message: "Wallet exported. Store the file offline.",
              });
            }}
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            Export
          </button>
          <button
            onClick={() => setShowKey((v) => !v)}
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            {showKey ? "Hide key" : "Reveal key"}
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  "Sign out clears your private key from this browser. Did you back it up?",
                )
              ) {
                signOut();
                push({ kind: "info", message: "Signed out." });
              }
            }}
            className="rounded-md border border-rose-900/60 px-3 py-1.5 text-xs text-rose-300 transition hover:border-rose-700 hover:bg-rose-950"
          >
            Sign out
          </button>
        </div>
      </div>

      {showKey ? (
        <div className="mt-4 rounded-md border border-amber-900/60 bg-amber-950/40 p-3">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] uppercase tracking-wide text-amber-300">
              Private key. Anyone with this controls every memory you own.
              Auto-hides in {REVEAL_TIMEOUT_MS / 1000}s.
            </p>
            <button
              onClick={copyKey}
              className="shrink-0 rounded border border-amber-700/70 px-2 py-0.5 text-[11px] text-amber-200 hover:bg-amber-900/40"
            >
              Copy
            </button>
          </div>
          <p
            className="mt-1 break-all font-mono text-xs text-amber-200 select-none"
            // Prevent accidental drag-select that puts the key in the
            // selection buffer.
            onMouseDown={(e) => e.preventDefault()}
          >
            {wallet.privateKey}
          </p>
        </div>
      ) : null}
    </div>
  );
}
