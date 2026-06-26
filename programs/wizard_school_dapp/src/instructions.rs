// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This file gathers instruction modules into one place. It is a common Anchor layout for splitting each action into its own file.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: add a `pub mod ...;` line when you create a new instruction file.
// GUIDE: - TO ADAPT: add a matching `pub use ...::*;` line so the main program can use that instruction's accounts and handler.
// GUIDE: HOW IT CONNECTS - It points to `programs/wizard_school_dapp/src/instructions/initialize.rs` and `programs/wizard_school_dapp/src/instructions/increment.rs`.
// GUIDE: HOW IT CONNECTS - The current wizard-school instructions are written directly in `programs/wizard_school_dapp/src/lib.rs`.
// ===== GUIDE END =====
// GUIDE: These module lines make Rust compile the files inside the `instructions/` folder.
pub mod initialize;
pub mod increment;

// GUIDE: These re-exports make the instruction types available as if they lived in this file.
pub use initialize::*;
pub use increment::*;
