"use client";

// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This React hook builds the Anchor `Program` client used by the UI. The client knows the program ID, instruction names, account types, and the connected wallet.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: import a different IDL and type if you rename or replace the Anchor program.
// GUIDE: - TO ADAPT: change provider options like `commitment` if the app needs a different confirmation level.
// GUIDE: HOW IT CONNECTS - `app/src/app/page.tsx` calls this hook before sending instructions from `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: HOW IT CONNECTS - The JSON IDL copied to `app/src/anchor/wizard_school_dapp.json` must match `app/src/anchor/wizard_school_dapp.ts`.
// ===== GUIDE END =====
import { useMemo } from "react";
import { AnchorProvider, Program } from "@coral-xyz/anchor";
import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
import idl from "./wizard_school_dapp.json";
import type { WizardSchoolDapp } from "./wizard_school_dapp";

export function useProgram(): Program<WizardSchoolDapp> | null {
  // GUIDE: The connection comes from `SolanaProviders`, and the wallet comes from the user's wallet adapter.
  const { connection } = useConnection();
  const wallet = useAnchorWallet();

  return useMemo(() => {
    // GUIDE: Without a connected wallet, the app cannot sign transactions, so callers receive `null`.
    if (!wallet) return null;

    // GUIDE: The Anchor provider combines the RPC connection and wallet signer for program calls.
    const provider = new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
    });

    // GUIDE: The IDL is the program's client map. It tells Anchor how to encode each instruction and decode each account.
    return new Program<WizardSchoolDapp>(
      idl as unknown as WizardSchoolDapp,
      provider,
    );
  }, [connection, wallet]);
}
