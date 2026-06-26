// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is an older counter initialization instruction. An instruction is one action a user can send to a Solana program.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change the `Initialize` accounts list when a new action needs different accounts.
// GUIDE: - TO ADAPT: change `handle_initialize` when the starting values or setup transfer should be different.
// GUIDE: HOW IT CONNECTS - It uses constants from `programs/wizard_school_dapp/src/constants.rs` and the `Counter` account from `programs/wizard_school_dapp/src/state.rs`.
// GUIDE: HOW IT CONNECTS - The main wizard-school `initialize_school` action currently lives in `programs/wizard_school_dapp/src/lib.rs`.
// ===== GUIDE END =====
use anchor_lang::prelude::*;

use crate::{constants::*, state::Counter};

// GUIDE: `#[derive(Accounts)]` makes Anchor check that the transaction provided every required account.
#[derive(Accounts)]
pub struct Initialize<'info> {
    // GUIDE: The payer signs the transaction and pays rent, which is the SOL needed to keep account data stored on-chain.
    #[account(mut)]
    pub payer: Signer<'info>,
    // GUIDE: This creates the counter PDA. A PDA is an address worked out from seeds, so the app can find it again.
    #[account(
        init,
        payer = payer,
        space = 8 + Counter::INIT_SPACE,
        seeds = [COUNTER_SEED],
        bump
    )]
    pub counter: Account<'info, Counter>,
    pub system_program: Program<'info, System>,
}

// GUIDE: The handler is the Rust function that runs after Anchor validates the accounts above.
pub fn handle_initialize(ctx: Context<Initialize>) -> Result<()> {
    // GUIDE: These fields set the counter's starting state.
    ctx.accounts.counter.count = 0;
    ctx.accounts.counter.authority = ctx.accounts.payer.key();

    // GUIDE: This CPI calls Solana's built-in system program. A CPI is one program calling another program.
    let cpi_accounts = anchor_lang::system_program::Transfer {
        from: ctx.accounts.payer.to_account_info(),
        to: ctx.accounts.counter.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(anchor_lang::system_program::ID, cpi_accounts);
    anchor_lang::system_program::transfer(cpi_ctx, HELLO_WORLD_LAMPORTS)?;

    // GUIDE: `msg!` writes a log line that can help during tests or transaction debugging.
    msg!("Hello, world! Counter initialized");
    Ok(())
}
