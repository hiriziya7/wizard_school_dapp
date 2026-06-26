// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is the TypeScript Anchor test suite. It sends real program instructions to a local test validator and checks the saved account data.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: add a new `it(...)` block for each new instruction or rule you want to test.
// GUIDE: - TO ADAPT: update the PDA helpers when seeds change in `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: - TO ADAPT: update expected account fields when `School`, `House`, or `PointEvent` changes.
// GUIDE: HOW IT CONNECTS - It calls instructions from `programs/wizard_school_dapp/src/lib.rs` through the generated types in `target/types/wizard_school_dapp`.
// GUIDE: HOW IT CONNECTS - Its PDA recipes match `app/src/anchor/pdas.ts` and `app/src/app/page.tsx`.
// ===== GUIDE END =====
import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorError } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import type { WizardSchoolDapp } from "../target/types/wizard_school_dapp";
import { assert } from "chai";

describe("wizard_school_dapp", () => {
  // GUIDE: The provider gives tests a wallet and a connection to the cluster Anchor started.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  // GUIDE: Anchor workspace loads the compiled program and its IDL, which is the JSON description of instructions and accounts.
  const program = anchor.workspace.WizardSchoolDapp as Program<WizardSchoolDapp>;
  const authority = provider.wallet.publicKey;

  // GUIDE: The school PDA is the deterministic address for this wallet's school account.
  const schoolPda = PublicKey.findProgramAddressSync(
    [Buffer.from("school"), authority.toBuffer()],
    program.programId
  )[0];

  // GUIDE: Each house PDA uses the school address plus the house name, matching `CreateHouse` in `programs/wizard_school_dapp/src/lib.rs`.
  const housePda = (name: string) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from("house"), schoolPda.toBuffer(), Buffer.from(name)],
      program.programId
    )[0];

  // GUIDE: Each event PDA uses the event index saved on the school account, matching `ChangePoints` in `programs/wizard_school_dapp/src/lib.rs`.
  const eventPda = (index: number) =>
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("event"),
        schoolPda.toBuffer(),
        new anchor.BN(index).toArrayLike(Buffer, "le", 8),
      ],
      program.programId
    )[0];

  // GUIDE: Local tests need SOL. An airdrop gives a test wallet lamports to pay fees and rent.
  const fund = async (publicKey: PublicKey) => {
    const signature = await provider.connection.requestAirdrop(
      publicKey,
      anchor.web3.LAMPORTS_PER_SOL
    );
    const latestBlockhash = await provider.connection.getLatestBlockhash();
    await provider.connection.confirmTransaction(
      { signature, ...latestBlockhash },
      "confirmed"
    );
  };

  before(async () => {
    // GUIDE: Fund the authority before it creates accounts.
    await fund(authority);
  });

  it("initializes a school", async () => {
    // GUIDE: This sends the `initialize_school` instruction and passes the PDA account Anchor expects.
    await program.methods
      .initializeSchool("Hogwarts")
      .accountsPartial({ school: schoolPda, authority })
      .rpc();

    // GUIDE: Fetching the account proves the transaction created and filled the school data.
    const school = await program.account.school.fetch(schoolPda);
    assert.equal(school.name, "Hogwarts");
    assert.equal(school.isClosed, false);
    assert.equal(school.houseCount, 0);
    assert.ok(school.authority.equals(authority));
  });

  it("creates two houses", async () => {
    // GUIDE: These transactions create two child accounts under the same school.
    await program.methods
      .createHouse("Gryffindor")
      .accountsPartial({ school: schoolPda, house: housePda("Gryffindor"), authority })
      .rpc();
    await program.methods
      .createHouse("Slytherin")
      .accountsPartial({ school: schoolPda, house: housePda("Slytherin"), authority })
      .rpc();

    // GUIDE: The school count and house fields confirm both the parent and child accounts changed correctly.
    const school = await program.account.school.fetch(schoolPda);
    assert.equal(school.houseCount, 2);
    const g = await program.account.house.fetch(housePda("Gryffindor"));
    assert.equal(g.name, "Gryffindor");
    assert.equal(g.points.toNumber(), 0);
  });

  it("rejects a non-authority creating a house", async () => {
    // GUIDE: This test uses a different wallet to prove the on-chain `has_one = authority` rule is enforced.
    const stranger = anchor.web3.Keypair.generate();
    await fund(stranger.publicKey);
    try {
      await program.methods
        .createHouse("Hufflepuff")
        .accountsPartial({
          school: schoolPda,
          house: housePda("Hufflepuff"),
          authority: stranger.publicKey,
        })
        .signers([stranger])
        .rpc();
      assert.fail("should have thrown");
    } catch (e) {
      // GUIDE: Anchor exposes custom Rust errors by code name, matching `SchoolError::Unauthorized`.
      assert.equal((e as AnchorError).error.errorCode.code, "Unauthorized");
    }
  });

  it("awards points and records an event", async () => {
    // GUIDE: Awarding points updates the house and creates an event account in the same transaction.
    await program.methods
      .awardPoints(new anchor.BN(50), "Brilliant potion", "Snape")
      .accountsPartial({
        school: schoolPda,
        house: housePda("Slytherin"),
        event: eventPda(0),
        authority,
      })
      .rpc();

    // GUIDE: These fetches prove the leaderboard total and history event both changed.
    const house = await program.account.house.fetch(housePda("Slytherin"));
    assert.equal(house.points.toNumber(), 50);
    const ev = await program.account.pointEvent.fetch(eventPda(0));
    assert.equal(ev.pointsDelta.toNumber(), 50);
    assert.equal(ev.reason, "Brilliant potion");
    const school = await program.account.school.fetch(schoolPda);
    assert.equal(school.eventCount.toNumber(), 1);
  });
});
