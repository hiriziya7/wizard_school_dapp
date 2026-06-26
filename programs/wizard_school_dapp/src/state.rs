// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This file defines an older `Counter` account shape. An account is Solana data stored at an address.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change this struct when a counter-style instruction needs to store different fields.
// GUIDE: - TO ADAPT: add `#[max_len(...)]` to string or vector fields so Anchor can calculate storage size.
// GUIDE: HOW IT CONNECTS - `programs/wizard_school_dapp/src/instructions/initialize.rs` creates this account and `programs/wizard_school_dapp/src/instructions/increment.rs` updates it.
// GUIDE: HOW IT CONNECTS - The current main wizard-school program is in `programs/wizard_school_dapp/src/lib.rs`.
// ===== GUIDE END =====
use anchor_lang::prelude::*;

// GUIDE: `#[account]` tells Anchor this struct can be saved in a Solana account.
// GUIDE: `InitSpace` lets Anchor calculate how many bytes to reserve when the account is created.
#[account]
#[derive(InitSpace)]
pub struct Counter {
    // GUIDE: This is the value the increment instruction changes.
    pub count: u64,
    // GUIDE: This wallet is allowed to increment the counter.
    pub authority: Pubkey,
}
