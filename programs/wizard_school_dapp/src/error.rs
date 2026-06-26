// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This file defines older counter error codes. Anchor turns these into readable failures for clients and tests.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: add an enum case when a new validation rule needs its own error.
// GUIDE: - TO ADAPT: edit the `#[msg(...)]` text when users should see a clearer explanation.
// GUIDE: HOW IT CONNECTS - `programs/wizard_school_dapp/src/instructions/increment.rs` uses these errors.
// GUIDE: HOW IT CONNECTS - The main wizard-school errors currently live in `SchoolError` in `programs/wizard_school_dapp/src/lib.rs`.
// ===== GUIDE END =====
use anchor_lang::prelude::*;

// GUIDE: `#[error_code]` marks this enum as an Anchor error list.
#[error_code]
pub enum ErrorCode {
    // GUIDE: This error means the signer is not the wallet saved as the counter authority.
    #[msg("Only the counter authority can update this counter")]
    Unauthorized,
    // GUIDE: This error means the counter hit the project limit from `programs/wizard_school_dapp/src/constants.rs`.
    #[msg("Counter has reached the maximum value")]
    CounterOverflow,
}
