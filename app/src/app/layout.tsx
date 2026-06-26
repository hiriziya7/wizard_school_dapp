// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is the Next.js root layout. It sets global fonts, metadata, and wraps every page with Solana providers.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change `metadata` for a different app title and search description.
// GUIDE: - TO ADAPT: add global wrappers here when every page needs shared state or styling.
// GUIDE: HOW IT CONNECTS - It imports `SolanaProviders` from `app/src/components/SolanaProviders.tsx`.
// GUIDE: HOW IT CONNECTS - It renders `app/src/app/page.tsx` through the `children` prop.
// ===== GUIDE END =====
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SolanaProviders } from "@/components/SolanaProviders";
import "./globals.css";

// GUIDE: These font helpers load Google fonts and expose CSS variables used on the `<html>` element.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// GUIDE: Next.js uses this metadata for the browser tab and page description.
// GUIDE: TO ADAPT: replace this with the public name and description for your next app.
export const metadata: Metadata = {
  title: "Wizard School",
  description: "A Solana house points dashboard for wizard schools.",
};

// GUIDE: RootLayout is the shell around every route in the app.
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
      <body className="min-h-full flex flex-col">
        {/* GUIDE: This makes wallet and Solana connection hooks work anywhere under `app/src/app`. */}
        <SolanaProviders>{children}</SolanaProviders>
      </body>
    </html>
  );
}
