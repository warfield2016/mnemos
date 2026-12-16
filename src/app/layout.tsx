import type { Metadata } from "next";
import { Bodoni_Moda, Geist, Geist_Mono } from "next/font/google";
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

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Mnemos: agent memory on Arkiv",
  description:
    "Wallet-owned memory for AI agents. Memories are Arkiv entities the user signs; any compatible client can read them.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bodoni.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-black text-zinc-100">
        <Providers>
          <TopBar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-zinc-900 px-6 py-6 text-center text-xs text-zinc-600">
            <p>
              Mnemos ·{" "}
              <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                app = mnemos:v1
              </code>{" "}
              · Braga testnet · ETHNS × Arkiv challenge
            </p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
