// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is the main Solana program. In Anchor, a program is the on-chain code that receives instructions, checks rules, and changes account data.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: change or add instruction functions inside `pub mod wizard_school_dapp` when your app needs new actions.
// GUIDE: - TO ADAPT: change the `School`, `House`, and `PointEvent` account structs when your app needs different on-chain data records.
// GUIDE: - TO ADAPT: change the `SchoolError` messages when your validation rules need clearer failures for users.
// GUIDE: HOW IT CONNECTS - `tests/wizard_school_dapp.ts` and `app/src/app/page.tsx` call these instructions through the generated IDL in `app/src/anchor/wizard_school_dapp.ts`.
// GUIDE: HOW IT CONNECTS - `app/src/anchor/pdas.ts` repeats the PDA seed recipes used in the account validation blocks below.
// ===== GUIDE END =====
use anchor_lang::prelude::*;

// GUIDE: `declare_id!` is the program's public address. The frontend and Anchor.toml must use this same address so transactions go to this program.
declare_id!("DQyZuRjwEAu7S21rSSQSPyfZgjZybtqmkK86zEueVCSj");

// GUIDE: A shared safety limit keeps one transaction from adding or removing an unrealistic number of points.
// GUIDE: TO ADAPT: change this for a different app-wide maximum, or replace it with a different rule.
const MAX_POINTS: u64 = 1_000_000;

// GUIDE: `#[program]` tells Anchor that the functions in this module are public instructions users can send from TypeScript.
#[program]
pub mod wizard_school_dapp {
    use super::*;

    // GUIDE: This creates the one `School` account for the connected wallet. The PDA is checked in `InitializeSchool` below.
    // GUIDE: TO ADAPT: this is the pattern for creating a top-level record for a new project.
    pub fn initialize_school(ctx: Context<InitializeSchool>, name: String) -> Result<()> {
        // GUIDE: `require!` stops the transaction early with a clear Anchor error if the input breaks a rule.
        require!(!name.is_empty(), SchoolError::EmptyName);
        require!(name.len() <= School::MAX_NAME, SchoolError::NameTooLong);

        // GUIDE: The mutable account is empty when Anchor creates it, so this block fills in every field the UI will later read.
        let school = &mut ctx.accounts.school;
        school.authority = ctx.accounts.authority.key();
        school.name = name;
        school.is_closed = false;
        school.house_count = 0;
        school.event_count = 0;
        school.winning_house = Pubkey::default();
        school.bump = ctx.bumps.school;
        Ok(())
    }

    // GUIDE: This creates a `House` account under a school and increments the school's count.
    // GUIDE: TO ADAPT: copy this pattern when a new child record belongs to a parent record.
    pub fn create_house(ctx: Context<CreateHouse>, name: String) -> Result<()> {
        require!(!name.is_empty(), SchoolError::EmptyName);
        require!(name.len() <= House::MAX_NAME, SchoolError::NameTooLong);

        // GUIDE: The house PDA is based on the school plus the house name, matching `housePda` in `app/src/anchor/pdas.ts`.
        let house = &mut ctx.accounts.house;
        house.school = ctx.accounts.school.key();
        house.name = name;
        house.points = 0;
        house.events_count = 0;
        house.created_at = Clock::get()?.unix_timestamp;
        house.bump = ctx.bumps.house;

        ctx.accounts.school.house_count += 1;
        Ok(())
    }

    // GUIDE: This public instruction adds points, then delegates the shared work to `apply_points`.
    // GUIDE: The frontend calls this from `changePoints` in `app/src/app/page.tsx`.
    pub fn award_points(
        ctx: Context<ChangePoints>,
        amount: u64,
        reason: String,
        professor: String,
    ) -> Result<()> {
        require!(amount > 0 && amount <= MAX_POINTS, SchoolError::BadAmount);
        apply_points(ctx, amount as i64, amount, reason, professor)
    }

    // GUIDE: This public instruction removes points, using a negative delta so the event history can show deductions.
    // GUIDE: The underflow check in `apply_points` prevents the total from going below zero.
    pub fn deduct_points(
        ctx: Context<ChangePoints>,
        amount: u64,
        reason: String,
        professor: String,
    ) -> Result<()> {
        require!(amount > 0 && amount <= MAX_POINTS, SchoolError::BadAmount);
        apply_points(ctx, -(amount as i64), amount, reason, professor)
    }

    // GUIDE: This marks the competition closed and stores the winning house address.
    // GUIDE: After this runs, `apply_points` rejects more point changes.
    pub fn close_competition(ctx: Context<CloseCompetition>) -> Result<()> {
        require!(!ctx.accounts.school.is_closed, SchoolError::Closed);

        let school = &mut ctx.accounts.school;
        school.is_closed = true;
        school.winning_house = ctx.accounts.winning_house.key();
        Ok(())
    }
}

// GUIDE: This helper holds the shared logic for awards and deductions so both instructions update accounts the same way.
// GUIDE: `delta` is signed, so positive values mean awards and negative values mean deductions.
fn apply_points(
    ctx: Context<ChangePoints>,
    delta: i64,
    amount: u64,
    reason: String,
    professor: String,
) -> Result<()> {
    // GUIDE: These checks protect the on-chain data before any account fields are changed.
    require!(amount > 0 && amount <= MAX_POINTS, SchoolError::BadAmount);
    require!(
        reason.len() <= PointEvent::MAX_REASON,
        SchoolError::ReasonTooLong
    );
    require!(
        professor.len() <= PointEvent::MAX_PROF,
        SchoolError::ProfTooLong
    );
    require!(!ctx.accounts.school.is_closed, SchoolError::Closed);

    let school_key = ctx.accounts.school.key();
    let house_key = ctx.accounts.house.key();
    let event_index = ctx.accounts.school.event_count;
    let now = Clock::get()?.unix_timestamp;

    {
        // GUIDE: `checked_add` and `checked_sub` avoid silent math bugs. Solana transactions should fail instead of storing bad numbers.
        let house = &mut ctx.accounts.house;
        house.points = if delta >= 0 {
            house
                .points
                .checked_add(amount)
                .ok_or(SchoolError::Overflow)?
        } else {
            house
                .points
                .checked_sub(amount)
                .ok_or(SchoolError::Underflow)?
        };
        house.events_count += 1;
    }

    {
        // GUIDE: Each point change creates a separate `PointEvent` account so the UI can show a history in `app/src/app/page.tsx`.
        let event = &mut ctx.accounts.event;
        event.school = school_key;
        event.house = house_key;
        event.points_delta = delta;
        event.reason = reason;
        event.professor = professor;
        event.created_at = now;
        event.event_index = event_index;
    }

    ctx.accounts.school.event_count += 1;
    Ok(())
}

// GUIDE: `#[derive(Accounts)]` makes Anchor validate the account list before `award_points` or `deduct_points` runs.
// GUIDE: A PDA is an address worked out from a recipe of inputs, so the app can always find the same account again.
#[derive(Accounts)]
pub struct ChangePoints<'info> {
    #[account(
        mut,
        seeds = [b"school", school.authority.as_ref()],
        bump = school.bump,
        has_one = authority @ SchoolError::Unauthorized
    )]
    pub school: Account<'info, School>,

    // GUIDE: `has_one = school` means the house must point back to this school, blocking updates to a house from another school.
    #[account(
        mut,
        has_one = school @ SchoolError::HouseWrongSchool
    )]
    pub house: Account<'info, House>,

    // GUIDE: This initializes the next event PDA using the current `school.event_count`, matching `eventPda` in `app/src/app/page.tsx`.
    #[account(
        init,
        payer = authority,
        space = 8 + PointEvent::INIT_SPACE,
        seeds = [b"event", school.key().as_ref(), &school.event_count.to_le_bytes()],
        bump
    )]
    pub event: Account<'info, PointEvent>,

    // GUIDE: A signer is the wallet that approved the transaction. Here it must match `school.authority`.
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

// GUIDE: These are the accounts required to create the school. Anchor creates the PDA and charges rent to `authority`.
#[derive(Accounts)]
pub struct InitializeSchool<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + School::INIT_SPACE,
        seeds = [b"school", authority.key().as_ref()],
        bump
    )]
    pub school: Account<'info, School>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

// GUIDE: These are the accounts required to create a house. The `name` argument is part of the PDA seed recipe.
#[derive(Accounts)]
#[instruction(name: String)]
pub struct CreateHouse<'info> {
    #[account(
        mut,
        seeds = [b"school", school.authority.as_ref()],
        bump = school.bump,
        has_one = authority @ SchoolError::Unauthorized
    )]
    pub school: Account<'info, School>,

    #[account(
        init,
        payer = authority,
        space = 8 + House::INIT_SPACE,
        seeds = [b"house", school.key().as_ref(), name.as_bytes()],
        bump
    )]
    pub house: Account<'info, House>,

    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

// GUIDE: These are the accounts required to close the competition. The winning house must belong to the school.
#[derive(Accounts)]
pub struct CloseCompetition<'info> {
    #[account(
        mut,
        seeds = [b"school", school.authority.as_ref()],
        bump = school.bump,
        has_one = authority @ SchoolError::Unauthorized
    )]
    pub school: Account<'info, School>,

    #[account(
        has_one = school @ SchoolError::HouseWrongSchool
    )]
    pub winning_house: Account<'info, House>,

    #[account(mut)]
    pub authority: Signer<'info>,
}

// GUIDE: `#[account]` means Anchor will store and load this struct as Solana account data.
// GUIDE: TO ADAPT: this struct is one on-chain data record. Copy this pattern to add a new data type.
#[account]
#[derive(InitSpace)]
pub struct School {
    pub authority: Pubkey,
    #[max_len(50)]
    pub name: String,
    pub is_closed: bool,
    pub house_count: u32,
    pub event_count: u64,
    pub winning_house: Pubkey,
    pub bump: u8,
}

impl School {
    // GUIDE: Anchor needs fixed maximum string sizes to calculate account storage space before creating the account.
    pub const MAX_NAME: usize = 50;
}

// GUIDE: A house belongs to one school and keeps the current point total shown on the leaderboard.
// GUIDE: These fields are read in `app/src/app/page.tsx` through `program.account.house.all`.
#[account]
#[derive(InitSpace)]
pub struct House {
    pub school: Pubkey,
    #[max_len(32)]
    pub name: String,
    pub points: u64,
    pub events_count: u32,
    pub created_at: i64,
    pub bump: u8,
}

impl House {
    // GUIDE: TO ADAPT: keep this max length in sync with any UI `maxLength` for house names in `app/src/app/page.tsx`.
    pub const MAX_NAME: usize = 32;
}

// GUIDE: A point event is a history row. The app creates one every time points are awarded or deducted.
// GUIDE: These fields are read for the Recent events panel in `app/src/app/page.tsx`.
#[account]
#[derive(InitSpace)]
pub struct PointEvent {
    pub school: Pubkey,
    pub house: Pubkey,
    pub points_delta: i64,
    #[max_len(100)]
    pub reason: String,
    #[max_len(50)]
    pub professor: String,
    pub created_at: i64,
    pub event_index: u64,
}

impl PointEvent {
    // GUIDE: TO ADAPT: keep these limits in sync with the form fields in `app/src/app/page.tsx`.
    pub const MAX_REASON: usize = 100;
    pub const MAX_PROF: usize = 50;
}

// GUIDE: Custom Anchor errors become readable error codes in TypeScript. `getErrorMessage` in `app/src/app/page.tsx` displays them.
// GUIDE: TO ADAPT: add one enum case for each validation failure that users should understand.
#[error_code]
pub enum SchoolError {
    #[msg("Name cannot be empty.")]
    EmptyName,
    #[msg("Name exceeds the maximum length.")]
    NameTooLong,
    #[msg("Only the school authority can perform this action.")]
    Unauthorized,
    #[msg("Reason exceeds the maximum length.")]
    ReasonTooLong,
    #[msg("Professor name exceeds the maximum length.")]
    ProfTooLong,
    #[msg("Point amount must be positive and within bounds.")]
    BadAmount,
    #[msg("The competition is closed; no further point changes.")]
    Closed,
    #[msg("This house does not belong to the supplied school.")]
    HouseWrongSchool,
    #[msg("Points total would overflow.")]
    Overflow,
    #[msg("Points total would go below zero.")]
    Underflow,
}
