"use client";

// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This component wraps the app with Solana wallet and RPC providers. A provider makes shared connection and wallet state available to child components.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change `clusterApiUrl("devnet")` when switching to localnet, devnet, or mainnet.
// GUIDE: - TO ADAPT: add wallet adapters to the `wallets` array if you want to support specific wallet plugins.
// GUIDE: HOW IT CONNECTS - `app/src/app/layout.tsx` wraps every page in this component.
// GUIDE: HOW IT CONNECTS - `app/src/anchor/useProgram.ts` reads the connection and wallet created here.
// ===== GUIDE END =====
import { type ReactNode, useMemo } from "react";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { clusterApiUrl } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";

export function SolanaProviders({ children }: { children: ReactNode }) {
  // GUIDE: This chooses the RPC endpoint the browser talks to. Devnet is Solana's public testing network.
  // GUIDE: TO ADAPT: use `clusterApiUrl("mainnet-beta")` for mainnet or a local URL such as `http://127.0.0.1:8899` for localnet.
  const endpoint = useMemo(() => clusterApiUrl("devnet"), []);
  // GUIDE: An empty wallet list lets the wallet adapter UI discover standard browser wallets.
  const wallets = useMemo(() => [], []);

  return (
    // GUIDE: `ConnectionProvider` supplies the Solana RPC connection to hooks like `useConnection`.
    <ConnectionProvider endpoint={endpoint}>
      {/* GUIDE: `WalletProvider` supplies the connected wallet and can reconnect automatically after refresh. */}
      <WalletProvider wallets={wallets} autoConnect>
        {/* GUIDE: `WalletModalProvider` powers the wallet popup opened by `WalletMultiButton` in `app/src/app/page.tsx`. */}
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
