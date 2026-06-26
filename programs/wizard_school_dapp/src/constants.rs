// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This file holds older counter constants. A constant is a value fixed at build time and reused in multiple instruction files.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change seed bytes when you want a different PDA address recipe.
// GUIDE: - TO ADAPT: change amount or limit constants when your validation rules change.
// GUIDE: HOW IT CONNECTS - `programs/wizard_school_dapp/src/instructions/initialize.rs` uses `COUNTER_SEED` and `HELLO_WORLD_LAMPORTS`.
// GUIDE: HOW IT CONNECTS - `programs/wizard_school_dapp/src/instructions/increment.rs` uses `COUNTER_SEED` and `MAX_COUNT`.
// ===== GUIDE END =====
use anchor_lang::prelude::*;

// GUIDE: `#[constant]` lets Anchor include this value in generated program metadata.
// GUIDE: This seed is the fixed part of the counter PDA recipe.
#[constant]
pub const COUNTER_SEED: &[u8] = b"counter";

// GUIDE: A lamport is the smallest unit of SOL. This older example transfers one lamport into the counter account.
#[constant]
pub const HELLO_WORLD_LAMPORTS: u64 = 1;

// GUIDE: This is the counter's maximum allowed value.
// GUIDE: TO ADAPT: change this when the counter instruction should allow a different limit.
#[constant]
pub const MAX_COUNT: u64 = 10;
