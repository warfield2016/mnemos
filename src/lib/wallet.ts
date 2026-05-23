// In-browser wallet. Only file that touches localStorage for keys.
//
// Caveat: localStorage is XSS-readable. Fine for a testnet GLM wallet you
// can rotate freely. A real deployment would WebCrypto-AES-GCM the key
// under a user passphrase before storing.

import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";

const STORAGE_KEY = "mnemos:wallet:pk";

export type LocalWallet = {
  address: Hex;
  privateKey: Hex;
};

export function loadWallet(): LocalWallet | null {
  if (typeof window === "undefined") return null;
  const pk = window.localStorage.getItem(STORAGE_KEY);
  if (!pk) return null;
  if (!isValidPrivateKey(pk)) {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
  return walletFromPk(pk as Hex);
}

export function createWallet(): LocalWallet {
  const pk = generatePrivateKey();
  saveWallet(pk);
  return walletFromPk(pk);
}

export function importWallet(privateKey: string): LocalWallet {
  const normalized = privateKey.trim().startsWith("0x")
    ? privateKey.trim()
    : `0x${privateKey.trim()}`;
  if (!isValidPrivateKey(normalized)) {
    throw new Error(
      "Invalid private key. Expected 0x-prefixed 32-byte hex string.",
    );
  }
  saveWallet(normalized as Hex);
  return walletFromPk(normalized as Hex);
}

export function clearWallet(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function exportWalletAsJson(wallet: LocalWallet): string {
  return JSON.stringify(
    {
      app: "mnemos",
      version: 1,
      address: wallet.address,
      privateKey: wallet.privateKey,
      exportedAt: new Date().toISOString(),
      warning:
        "This file contains your private key. Anyone with it can spend any GLM and rewrite any memory you own. Store it offline.",
    },
    null,
    2,
  );
}

function saveWallet(pk: Hex): void {
  window.localStorage.setItem(STORAGE_KEY, pk);
}

function walletFromPk(pk: Hex): LocalWallet {
  const account = privateKeyToAccount(pk);
  return { address: account.address, privateKey: pk };
}

function isValidPrivateKey(pk: string): boolean {
  return /^0x[0-9a-fA-F]{64}$/.test(pk);
}
