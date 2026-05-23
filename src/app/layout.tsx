import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { TopBar } from "@/components/TopBar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mnemos — Agent memory you actually own",
  description:
    "Mnemos is a wallet-owned memory layer for AI agents, built on Arkiv. Memories are entities you control on a public, tamper-proof ledger — readable by any agent, mutable only by you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-black text-zinc-100">
        <Providers>
          <TopBar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-zinc-900 px-6 py-6 text-center text-xs text-zinc-600">
            <p>
              Mnemos · entities tagged with{" "}
              <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                app = mnemos:v1
              </code>{" "}
              · network: Braga testnet · made for the ETHNS × Arkiv challenge
            </p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
