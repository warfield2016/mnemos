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
  title: "Mnemos: AI memory that belongs to you",
  description:
    "Keeps what AI assistants learn about you under your own wallet, so it follows you from app to app.",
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
              Runs on Arkiv&apos;s Rabdi test network. Built for the ETHNS ×
              Arkiv challenge.
            </p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
