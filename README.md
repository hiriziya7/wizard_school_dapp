# Wizard School Dapp

Wizard School is a Solana Anchor + Next.js app for running a house points competition.

The current devnet build lets a wallet:

1. Create one school.
2. Create houses inside that school.
3. Award or deduct points.
4. Read a live leaderboard.
5. Read recent point events.
6. Close the competition and block future point changes.

## Current Deployment

- Cluster: `devnet`
- Program ID: `DQyZuRjwEAu7S21rSSQSPyfZgjZybtqmkK86zEueVCSj`
- Frontend cluster setting: `app/src/components/SolanaProviders.tsx`
- Frontend IDL: `app/src/anchor/wizard_school_dapp.json`

The deployed devnet program has been smoke-tested with the full story: initialize, create 2 houses, award, deduct, close, and confirm that another award fails with `Closed`.

## Quick Start

Install the Anchor project dependencies:

```bash
npm install
```

Install the frontend dependencies:

```bash
cd app
npm install
cd ..
```

Build the Solana program:

```bash
anchor build
```

Run the local test suite:

```bash
anchor test --validator legacy
```

The `--validator legacy` flag matters because Anchor 1.1 defaults to Surfpool. This project is tested with the normal Solana local validator path.

Run the UI:

```bash
cd app
npm run dev
```

Open:

```text
http://localhost:3000
```

In Phantom or another wallet:

1. Switch the wallet network to `Devnet`.
2. Make sure the connected wallet has devnet SOL.
3. Connect the wallet to the app.

## Demo Script

Use this exact flow when showing the project:

1. Connect a devnet wallet.
2. Click `Initialize school`.
3. Confirm the transaction in the wallet.
4. Create two houses.
5. Check that both houses appear on the leaderboard with `0` points.
6. Award points to one house.
7. Check that the leaderboard and recent events update.
8. Deduct points from a house.
9. Check that the leaderboard and recent events update again.
10. Close the competition.
11. Confirm the page says the competition is closed.
12. Try to award again. The UI should block it, and the program returns `Closed`.

If you click `Initialize school` twice with the same wallet, the second transaction fails because one wallet can only have one school PDA.

## Files To Read First

Start here when forking this into a new project:

For a deeper walkthrough of how the files connect, also read `PROJECT_MAP.md`.

- `programs/wizard_school_dapp/src/lib.rs`
  - This is the on-chain program.
  - Change this when the rules or stored account data change.
  - The important pieces are the instruction functions, account structs, PDA seed rules, and custom errors.

- `app/src/app/page.tsx`
  - This is the main UI.
  - Change this when forms, buttons, read-backs, or page layout change.
  - It shows how each button calls one Anchor instruction and then reloads state.

- `app/src/components/SolanaProviders.tsx`
  - This chooses the frontend Solana cluster.
  - Change `clusterApiUrl("devnet")` when switching to localnet or mainnet.

- `app/src/anchor/pdas.ts`
  - This calculates account addresses in the browser.
  - Keep these PDA seeds exactly matched with the Rust `seeds = [...]` rules.

- `app/src/anchor/useProgram.ts`
  - This creates the Anchor client used by the React page.
  - Change this if the IDL or program name changes.

- `tests/wizard_school_dapp.ts`
  - This is the main TypeScript test suite.
  - Add tests here for every new instruction or rule.

- `programs/wizard_school_dapp/tests/test_initialize.rs`
  - This is a smaller Rust-side LiteSVM test.
  - Use it for fast checks of individual instructions.

Some files under `programs/wizard_school_dapp/src/instructions/`, plus `constants.rs`, `error.rs`, and `state.rs`, are older counter-example files. They are commented for learning, but the active Wizard School program lives in `programs/wizard_school_dapp/src/lib.rs`.

## How To Tweak This For A New Project

1. Change the account structs in `programs/wizard_school_dapp/src/lib.rs`.
2. Change or add instruction functions in the same file.
3. Keep PDA seed rules simple and write matching helpers in `app/src/anchor/pdas.ts`.
4. Run `anchor build`.
5. Copy/update the IDL and types used by the app:

```bash
cp target/idl/wizard_school_dapp.json app/src/anchor/wizard_school_dapp.json
cp target/types/wizard_school_dapp.ts app/src/anchor/wizard_school_dapp.ts
```

6. Update the UI forms in `app/src/app/page.tsx`.
7. Update tests in `tests/wizard_school_dapp.ts`.
8. Run:

```bash
anchor test --validator legacy
cd app
npm run lint
npm run build
```

## Devnet Deploy

Use devnet for public testing before mainnet:

```bash
anchor build
anchor deploy --provider.cluster devnet --provider.wallet .anchor/test-wallet.json
```

The deploy wallet needs devnet SOL. Devnet SOL is free test SOL and has no real value.

After deploy:

1. Confirm the program account exists on devnet.
2. Restart the UI.
3. Run the demo script above from a devnet wallet.

## Mainnet Deploy

Only deploy to mainnet when devnet is green and the funded mainnet keypair is ready:

```bash
solana config set --url mainnet-beta --keypair /path/to/funded-keypair.json
solana balance
anchor build
anchor deploy --provider.cluster mainnet
anchor keys sync
```

If the program ID changes:

1. Rebuild.
2. Redeploy.
3. Copy the new IDL/types into `app/src/anchor/`.
4. Update `app/src/components/SolanaProviders.tsx` to `clusterApiUrl("mainnet-beta")`.
5. Smoke-test exactly one instruction, such as creating a school.

Keep the upgrade authority keypair safe. Return leftover mainnet SOL or authority as agreed with the project owner.

## Common Errors

`account already in use`

You clicked initialize twice with the same wallet. The first one worked. Continue by creating houses.

`Attempt to debit an account but found no record of a prior credit`

The wallet paying the transaction has no SOL on the selected cluster. On devnet, fund the wallet with devnet SOL.

`Program account not found`

The frontend is pointing at a program ID that is not deployed on the selected cluster. Check the program ID in `app/src/anchor/wizard_school_dapp.json`, `Anchor.toml`, and `declare_id!`.
