# Wizard School Project Map

Known-working reference:

- Cluster: `devnet`
- Program ID: `DQyZuRjwEAu7S21rSSQSPyfZgjZybtqmkK86zEueVCSj`
- Full story tested: initialize school, create houses, award, deduct, close, and block another award.

## 1) FILE TREE

- `Anchor.toml` - Anchor CLI settings for program IDs, local testing, wallet, cluster, and test script.
- `programs/wizard_school_dapp/Cargo.toml` - Rust package settings and dependencies for the on-chain program.
- `programs/wizard_school_dapp/src/lib.rs` - Main Anchor program with school, house, point event instructions, account data, and errors.
- `programs/wizard_school_dapp/src/constants.rs` - Older counter example constants for seeds, lamports, and max count.
- `programs/wizard_school_dapp/src/error.rs` - Older counter example errors.
- `programs/wizard_school_dapp/src/instructions.rs` - Older counter example module exports.
- `programs/wizard_school_dapp/src/instructions/initialize.rs` - Older counter example initialize instruction.
- `programs/wizard_school_dapp/src/instructions/increment.rs` - Older counter example increment instruction.
- `programs/wizard_school_dapp/src/state.rs` - Older counter example account data.
- `programs/wizard_school_dapp/tests/test_initialize.rs` - Rust LiteSVM test for initializing a school.
- `tests/wizard_school_dapp.ts` - TypeScript Anchor test for school creation, house creation, authorization, and point events.
- `app/src/anchor/pdas.ts` - Frontend helpers for calculating school and house PDA addresses.
- `app/src/anchor/useProgram.ts` - React hook that builds the Anchor `Program` client from the wallet, connection, IDL, and type.
- `app/src/anchor/wizard_school_dapp.ts` - TypeScript IDL type used by the frontend Anchor client.
- `app/src/anchor/wizard_school_dapp.json` - Runtime IDL JSON copied from Anchor build output.
- `app/src/components/SolanaProviders.tsx` - Wallet and RPC provider wrapper for the Next.js app.
- `app/src/app/layout.tsx` - Next.js root layout that loads fonts, global CSS, and Solana providers.
- `app/src/app/page.tsx` - Main dashboard UI and all frontend read/write calls to the program.
- `app/src/app/globals.css` - Global Tailwind import, theme tokens, and body styles.
- `PROJECT_MAP.md` - This navigation document.

## 2) HOW IT ALL CONNECTS

Full action traced: awarding points to a house.

1. The user connects a wallet on `app/src/app/page.tsx` through `WalletMultiButton`, which depends on `SolanaProviders` in `app/src/components/SolanaProviders.tsx`.
2. `Home` in `app/src/app/page.tsx` calls `useProgram` from `app/src/anchor/useProgram.ts`. That hook creates the Anchor `Program` client from `app/src/anchor/wizard_school_dapp.json` and the `WizardSchoolDapp` type.
3. The user fills the "Award or deduct" form and clicks "Submit point change" in `app/src/app/page.tsx`.
4. The form calls `changePoints` in `app/src/app/page.tsx`.
5. `changePoints` reads the current `School` account with `program.account.school.fetch(schoolAddress)` so it knows the next event index.
6. `changePoints` calculates the house account address with `housePda` from `app/src/anchor/pdas.ts`.
7. `changePoints` calculates the event account address with `eventPda` in `app/src/app/page.tsx`. This matches the event seeds in `ChangePoints` in `programs/wizard_school_dapp/src/lib.rs`.
8. `changePoints` chooses `program.methods.awardPoints` when the form action is "award".
9. The frontend sends the transaction with these accounts: `school`, `house`, `event`, and `authority`.
10. Anchor receives the transaction in `award_points` in `programs/wizard_school_dapp/src/lib.rs`.
11. Anchor first validates the `ChangePoints` accounts in `programs/wizard_school_dapp/src/lib.rs`: the school PDA must match, the authority must match the school, the house must belong to the school, and the event PDA must match the next event index.
12. `award_points` checks the amount and calls `apply_points` in `programs/wizard_school_dapp/src/lib.rs`.
13. `apply_points` checks reason length, professor length, and whether the competition is closed.
14. `apply_points` updates `House.points`, increments `House.events_count`, writes a new `PointEvent`, and increments `School.event_count`.
15. Back in `app/src/app/page.tsx`, `changePoints` calls `refreshSchool`.
16. `refreshSchool` fetches the `School` account, calls `loadLeaderboard` to fetch `House` accounts, and calls `loadEvents` to fetch `PointEvent` accounts.
17. React state updates in `app/src/app/page.tsx`, and the leaderboard plus recent events panels display the new on-chain data.

## 3) WHERE TO CHANGE THINGS

- Add a new on-chain data type (account): edit `programs/wizard_school_dapp/src/lib.rs`. Add a new `#[account]` struct, give variable-size fields a max length, add any PDA account validation that creates or reads it, then regenerate the IDL and client files.
- Add a new instruction (a new action the program can do): edit `programs/wizard_school_dapp/src/lib.rs`. Add a new function inside `pub mod wizard_school_dapp`, add a matching `#[derive(Accounts)]` struct, add tests in `tests/wizard_school_dapp.ts` or `programs/wizard_school_dapp/tests/test_initialize.rs`, then regenerate the IDL and client files.
- Change a validation rule or error message: edit `require!` checks and `SchoolError` in `programs/wizard_school_dapp/src/lib.rs`. If the frontend has matching field limits, update `app/src/app/page.tsx`.
- Add a new form/button in the UI: edit `app/src/app/page.tsx`. Add React state if needed, add a handler that calls `program.methods.<instructionName>`, calculate any PDA addresses, and add JSX for the form or button.
- Read and display a new piece of on-chain data: edit the account struct in `programs/wizard_school_dapp/src/lib.rs`, regenerate client files, then update the view types, fetch logic, and JSX in `app/src/app/page.tsx`.
- Switch network (local / devnet / mainnet): edit `[provider] cluster` in `Anchor.toml`, the endpoint in `app/src/components/SolanaProviders.tsx`, and the Explorer URL in `explorerTx` in `app/src/app/page.tsx`. Make sure the program ID for that network matches `declare_id!` in `programs/wizard_school_dapp/src/lib.rs`.
- Regenerate the client after changing the program: from the project root, run:

```bash
anchor build
cp target/idl/wizard_school_dapp.json app/src/anchor/wizard_school_dapp.json
cp target/types/wizard_school_dapp.ts app/src/anchor/wizard_school_dapp.ts
```

## 4) GLOSSARY

- Anchor - A Rust framework that removes a lot of Solana boilerplate. It checks accounts, generates client files, and gives you macros like `#[program]`.
- Program - Solana's name for on-chain code. In this project, the program lives in `programs/wizard_school_dapp/src/lib.rs`.
- Account - A Solana data record stored at an address. Programs read and write accounts.
- Instruction - One action sent to a program, such as `initialize_school`, `create_house`, or `award_points`.
- Transaction - A signed request sent to Solana. It can contain one or more instructions.
- Signer - A wallet or keypair that approves a transaction with its private key.
- Authority - The wallet this program trusts to manage a school.
- Public key / Pubkey - A public address for a wallet, program, or account.
- PDA - Program Derived Address. It is an address calculated from seeds and a program ID, so the app can find the same account again without storing the address elsewhere.
- Seed - One input in a PDA recipe, such as the word `school` or a wallet address.
- Bump - A small number Anchor stores so it can prove a PDA belongs to the program.
- Account constraint - An Anchor rule in `#[account(...)]`, such as `mut`, `init`, `seeds`, or `has_one`.
- `init` - An Anchor constraint that creates a new account.
- `mut` - An Anchor constraint that says the account data may change.
- `payer` - The signer that pays SOL for account creation.
- `space` - The number of bytes to reserve for account data.
- `has_one` - An Anchor constraint that checks one account field equals another account's public key.
- Discriminator - A short byte tag Anchor stores before account data or instruction data so it knows what type it is reading.
- IDL - Interface Definition Language. It is a JSON description of program instructions, accounts, errors, and types for TypeScript clients.
- Lamports - The smallest unit of SOL. One SOL is 1,000,000,000 lamports.
- Rent - SOL held by an account so its data can stay stored on-chain.
- System program - Solana's built-in program for creating accounts and transferring SOL.
- CPI - Cross-Program Invocation. It means one Solana program calls another program.
- RPC - The network API your frontend uses to talk to Solana.
- Cluster - A Solana network. Common clusters are localnet, devnet, and mainnet-beta.
- Localnet - A Solana validator running on your machine for development.
- Devnet - Solana's public testing network.
- Mainnet-beta - Solana's real network where production assets live.
- Validator - A Solana node that runs transactions and stores the chain state.
- Provider - In Anchor, the object that combines a wallet and RPC connection for program calls.
- Wallet adapter - The frontend library that connects browser wallets to React.
- BN - Anchor's big-number type for values like `u64` that can be too large for normal JavaScript numbers.
- `u64` - An unsigned 64-bit integer in Rust. It cannot be negative.
- `i64` - A signed 64-bit integer in Rust. It can be positive or negative.
- `memcmp` filter - An RPC filter that fetches only accounts whose bytes match a value at a specific offset.
