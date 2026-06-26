// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is an older counter increment instruction. It shows the pattern for checking a signer and updating one stored account.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change the `Increment` accounts list when a new action needs different accounts.
// GUIDE: - TO ADAPT: change `handle_increment` when the update rule or limit should be different.
// GUIDE: HOW IT CONNECTS - It uses `COUNTER_SEED` and `MAX_COUNT` from `programs/wizard_school_dapp/src/constants.rs`, `ErrorCode` from `programs/wizard_school_dapp/src/error.rs`, and `Counter` from `programs/wizard_school_dapp/src/state.rs`.
// GUIDE: HOW IT CONNECTS - The active wizard-school point-changing logic is in `programs/wizard_school_dapp/src/lib.rs`.
// ===== GUIDE END =====
use anchor_lang::prelude::*;

use crate::{constants::*, error::ErrorCode, state::Counter};

// GUIDE: Anchor validates this account list before running `handle_increment`.
#[derive(Accounts)]
pub struct Increment<'info> {
    // GUIDE: The counter address must match the `COUNTER_SEED` PDA recipe.
    #[account(mut, seeds = [COUNTER_SEED], bump)]
    pub counter: Account<'info, Counter>,
    // GUIDE: The authority signer proves that the wallet owner approved the transaction.
    pub authority: Signer<'info>,
}

// GUIDE: This handler checks the rules, updates the count, and logs the new value.
pub fn handle_increment(ctx: Context<Increment>) -> Result<()> {
    // GUIDE: Only the wallet saved in the counter can update it.
    require_keys_eq!(
        ctx.accounts.counter.authority,
        ctx.accounts.authority.key(),
        ErrorCode::Unauthorized,
    );
    // GUIDE: This validation keeps the counter from growing beyond the project limit.
    require!(
        ctx.accounts.counter.count < MAX_COUNT,
        ErrorCode::CounterOverflow,
    );

    // GUIDE: After the checks pass, the account data is changed and Solana stores the new value.
    ctx.accounts.counter.count += 1;
    msg!("Hello, world! Counter is now {}", ctx.accounts.counter.count);
    Ok(())
}
