// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is a Rust test that runs the compiled program in LiteSVM, a small local Solana simulator.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: add more tests here when you want fast Rust-side checks without starting a full validator.
// GUIDE: - TO ADAPT: change the instruction and account setup when testing a different program action.
// GUIDE: HOW IT CONNECTS - It calls `initialize_school` from `programs/wizard_school_dapp/src/lib.rs` using Anchor-generated instruction and account types.
// GUIDE: HOW IT CONNECTS - The TypeScript integration tests for the same program live in `tests/wizard_school_dapp.ts`.
// ===== GUIDE END =====
use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

#[test]
fn test_initialize_school() {
    // GUIDE: The program id must match `declare_id!` in `programs/wizard_school_dapp/src/lib.rs`.
    let program_id = wizard_school_dapp::id();
    // GUIDE: This test wallet pays for the new school account and becomes the school's authority.
    let payer = Keypair::new();
    // GUIDE: This repeats the school PDA recipe from the program: the word `school` plus the payer wallet.
    let school = Pubkey::find_program_address(&[b"school", payer.pubkey().as_ref()], &program_id).0;
    // GUIDE: LiteSVM lets the test run Solana transactions in memory instead of using devnet or localnet.
    let mut svm = LiteSVM::new();
    // GUIDE: The compiled `.so` file is the deployable Solana program binary that LiteSVM executes.
    let bytes = include_bytes!(concat!(
        env!("CARGO_TARGET_TMPDIR"),
        "/../deploy/wizard_school_dapp.so"
    ));
    svm.add_program(program_id, bytes).unwrap();
    // GUIDE: The payer needs lamports, which are tiny units of SOL, to pay rent and transaction fees in the simulator.
    svm.airdrop(&payer.pubkey(), 1_000_000_000).unwrap();

    // GUIDE: This builds the same instruction a TypeScript client would send through the IDL.
    let instruction = Instruction::new_with_bytes(
        program_id,
        &wizard_school_dapp::instruction::InitializeSchool {
            name: "Wizard School".to_string(),
        }
        .data(),
        wizard_school_dapp::accounts::InitializeSchool {
            school,
            authority: payer.pubkey(),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    // GUIDE: A Solana transaction needs a recent blockhash and a signer before it can run.
    let blockhash = svm.latest_blockhash();
    let msg = Message::new_with_blockhash(&[instruction], Some(&payer.pubkey()), &blockhash);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), &[&payer]).unwrap();

    // GUIDE: Sending the transaction runs the program instruction inside LiteSVM.
    let res = svm.send_transaction(tx);
    assert!(res.is_ok());

    // GUIDE: After the transaction, the test loads the on-chain account data and checks every starting field.
    let school_account = svm.get_account(&school).unwrap();
    let mut data: &[u8] = &school_account.data;
    let school_state = wizard_school_dapp::School::try_deserialize(&mut data).unwrap();
    assert_eq!(school_state.authority, payer.pubkey());
    assert_eq!(school_state.name, "Wizard School");
    assert!(!school_state.is_closed);
    assert_eq!(school_state.house_count, 0);
    assert_eq!(school_state.event_count, 0);
    assert_eq!(school_state.winning_house, Pubkey::default());
}
