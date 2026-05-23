"use client";

/**
 * Global providers for wallet state, balance polling, and toast notifications.
 * Stays under one tree so any component can read the active wallet without
 * prop-drilling.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  clearWallet,
  createWallet,
  importWallet,
  loadWallet,
  type LocalWallet,
} from "@/lib/wallet";
import { getBalanceGlm } from "@/lib/balance";

// ----- Wallet context ------------------------------------------------------

type WalletState = {
  wallet: LocalWallet | null;
  balance: string | null;
  loading: boolean;
  generate: () => void;
  importPrivateKey: (pk: string) => void;
  signOut: () => void;
  refreshBalance: () => Promise<void>;
};

const WalletContext = createContext<WalletState | null>(null);

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <Providers>");
  return ctx;
}

// ----- Toast context -------------------------------------------------------

export type Toast = {
  id: number;
  kind: "info" | "success" | "error";
  message: string;
  link?: { label: string; href: string };
};

type ToastState = {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastState | null>(null);

export function useToast(): ToastState {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <Providers>");
  return ctx;
}

// ----- Providers root ------------------------------------------------------

export function Providers({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<LocalWallet | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(1);

  useEffect(() => {
    setWallet(loadWallet());
    setLoading(false);
  }, []);

  const refreshBalance = useCallback(async () => {
    if (!wallet) {
      setBalance(null);
      return;
    }
    try {
      const b = await getBalanceGlm(wallet.address);
      setBalance(b);
    } catch (err) {
      console.error("Failed to fetch balance", err);
      setBalance(null);
    }
  }, [wallet]);

  useEffect(() => {
    refreshBalance();
    if (!wallet) return;
    const id = setInterval(refreshBalance, 15_000);
    return () => clearInterval(id);
  }, [wallet, refreshBalance]);

  const push = useCallback((toast: Omit<Toast, "id">) => {
    const id = nextToastId.current++;
    setToasts((t) => [...t, { ...toast, id }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 6_000);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const walletValue = useMemo<WalletState>(
    () => ({
      wallet,
      balance,
      loading,
      generate: () => setWallet(createWallet()),
      importPrivateKey: (pk: string) => setWallet(importWallet(pk)),
      signOut: () => {
        clearWallet();
        setWallet(null);
        setBalance(null);
      },
      refreshBalance,
    }),
    [wallet, balance, loading, refreshBalance],
  );

  const toastValue = useMemo<ToastState>(
    () => ({ toasts, push, dismiss }),
    [toasts, push, dismiss],
  );

  return (
    <WalletContext.Provider value={walletValue}>
      <ToastContext.Provider value={toastValue}>
        {children}
        <ToastTray />
      </ToastContext.Provider>
    </WalletContext.Provider>
  );
}

function ToastTray() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto max-w-sm rounded-lg border px-4 py-3 text-sm shadow-2xl backdrop-blur ${
            t.kind === "error"
              ? "border-rose-500/40 bg-rose-950/80 text-rose-100"
              : t.kind === "success"
                ? "border-emerald-500/40 bg-emerald-950/80 text-emerald-100"
                : "border-zinc-700/60 bg-zinc-900/90 text-zinc-100"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="leading-snug">{t.message}</p>
              {t.link ? (
                <a
                  className="mt-1 inline-block font-mono text-xs underline opacity-80 hover:opacity-100"
                  href={t.link.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t.link.label} ↗
                </a>
              ) : null}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              className="text-zinc-400 hover:text-zinc-100"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
