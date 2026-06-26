// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This file calculates the frontend addresses for on-chain accounts. A PDA is an address worked out from a recipe of inputs, so the app can always find the same account again.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: add a helper here whenever a new on-chain account uses PDA seeds.
// GUIDE: - TO ADAPT: keep each seed recipe exactly in sync with the matching `#[account(seeds = ...)]` block in `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: HOW IT CONNECTS - `app/src/app/page.tsx` uses these helpers before calling program instructions.
// GUIDE: HOW IT CONNECTS - The same PDA seeds are tested in `tests/wizard_school_dapp.ts`.
// ===== GUIDE END =====
import { PublicKey } from "@solana/web3.js";

// GUIDE: Solana PDA seeds are bytes, so this helper turns a readable word like `school` into bytes.
const seed = (value: string) => new TextEncoder().encode(value);

// GUIDE: The school address is based on the authority wallet. One wallet gets one school PDA for this program.
// GUIDE: TO ADAPT: change this only if the `InitializeSchool` seeds change in `programs/wizard_school_dapp/src/lib.rs`.
export const schoolPda = (authority: PublicKey, programId: PublicKey) =>
  PublicKey.findProgramAddressSync(
    [seed("school"), authority.toBuffer()],
    programId,
  )[0];

// GUIDE: The house address is based on its parent school plus its name, so two schools can reuse the same house name.
// GUIDE: TO ADAPT: copy this pattern for a new child account that belongs to a parent account.
export const housePda = (
  school: PublicKey,
  name: string,
  programId: PublicKey,
) =>
  PublicKey.findProgramAddressSync(
    [seed("house"), school.toBuffer(), seed(name)],
    programId,
  )[0];
