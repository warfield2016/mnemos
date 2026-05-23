"use client";

import { useState } from "react";
import { useWallet, useToast } from "@/app/providers";
import { exportWalletAsJson } from "@/lib/wallet";
import {
  EXPLORER_URL,
  FAUCET_URL,
  explorerAddressUrl,
} from "@/lib/arkiv";
import { truncateHex, formatGlm } from "@/lib/format";

export function WalletPanel() {
  const { wallet, balance, generate, importPrivateKey, signOut } = useWallet();
  const { push } = useToast();
  const [importValue, setImportValue] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [showKey, setShowKey] = useState(false);

  if (!wallet) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-950 to-black p-6">
        <h2 className="text-lg font-semibold text-zinc-100">
          Your data starts with your keys
        </h2>
        <p className="mt-2 max-w-xl text-sm text-zinc-400">
          Generate an in-browser wallet to start writing memories to Arkiv.
          Your private key stays on this device — we never see it, no server
          stores it. You can export it anytime to use Mnemos data from any
          other client.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => {
              generate();
              push({
                kind: "success",
                message: "Wallet generated. Top it up from the Braga faucet to start writing memories.",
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
              } catch (err) {
                push({
                  kind: "error",
                  message:
                    err instanceof Error ? err.message : "Failed to import key",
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
              push({ kind: "info", message: "Wallet exported. Store the file offline." });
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
          <p className="text-[11px] uppercase tracking-wide text-amber-300">
            Private key — anyone with this controls every memory you own.
          </p>
          <p className="mt-1 break-all font-mono text-xs text-amber-200">
            {wallet.privateKey}
          </p>
        </div>
      ) : null}
    </div>
  );
}
