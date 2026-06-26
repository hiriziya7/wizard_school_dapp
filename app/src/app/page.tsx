"use client";

// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This is the main dashboard page. It lets a wallet create a school, create houses, award or deduct points, close the competition, and read the updated on-chain data.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: add or change forms and buttons here when users need new actions.
// GUIDE: - TO ADAPT: update the displayed fields here when `School`, `House`, or `PointEvent` changes in `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: - TO ADAPT: keep PDA calls in sync with `app/src/anchor/pdas.ts` and account seed rules in `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: HOW IT CONNECTS - `app/src/anchor/useProgram.ts` gives this page the Anchor program client.
// GUIDE: HOW IT CONNECTS - `app/src/anchor/pdas.ts` calculates the `school` and `house` addresses passed into Rust instructions.
// GUIDE: HOW IT CONNECTS - The instruction functions called here are defined in `programs/wizard_school_dapp/src/lib.rs`.
// ===== GUIDE END =====
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { AnchorError, BN } from "@coral-xyz/anchor";
import dynamic from "next/dynamic";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { housePda, schoolPda } from "@/anchor/pdas";
import { useProgram } from "@/anchor/useProgram";

// GUIDE: The wallet button depends on browser wallet APIs, so `ssr: false` keeps Next.js from rendering it on the server.
const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false },
);

// GUIDE: These small view types describe the data shape this page needs after decoding Solana accounts.
type LeaderboardHouse = {
  address: string;
  name: string;
  points: number;
};

type PointEventRow = {
  delta: number;
  house: string;
  index: number;
  professor: string;
  reason: string;
};

type SchoolView = {
  eventCount: string;
  houseCount: number;
  isClosed: boolean;
  name: string;
  winningHouse: string;
};

type Status = {
  kind: "success" | "error";
  message: string;
  signature?: string;
} | null;

// GUIDE: This builds a devnet Solana Explorer link for a successful transaction signature.
// GUIDE: TO ADAPT: keep the cluster query in sync with `app/src/components/SolanaProviders.tsx`.
const explorerTx = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=devnet`;

// GUIDE: Anchor errors include custom Rust error codes. This helper turns them into a readable status message.
function getErrorMessage(error: unknown) {
  const anchorCode = (error as AnchorError).error?.errorCode?.code;
  const message = error instanceof Error ? error.message : String(error);

  return anchorCode ? `${anchorCode}: ${message}` : message;
}

// GUIDE: Event PDAs use the school address and event index. The Rust seed rule lives in `ChangePoints` in `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: BN is Anchor's big-number type, used because Solana `u64` values can be larger than JavaScript's safe integer range.
function eventPda(school: PublicKey, eventIndex: BN, programId: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [
      new TextEncoder().encode("event"),
      school.toBuffer(),
      eventIndex.toArrayLike(Uint8Array, "le", 8),
    ],
    programId,
  )[0];
}

// GUIDE: Short addresses are easier to scan in the UI while still letting users recognize the account.
function shortKey(key: string) {
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

export default function Home() {
  // GUIDE: `useProgram` returns `null` until the wallet is connected, because transactions need a signer.
  const program = useProgram();
  const { publicKey } = useWallet();
  // GUIDE: Form state stores values before the user sends a transaction.
  const [schoolName, setSchoolName] = useState("Wizard School");
  const [houseName, setHouseName] = useState("");
  const [pointForm, setPointForm] = useState({
    amount: "10",
    houseName: "",
    kind: "award" as "award" | "deduct",
    professor: "",
    reason: "",
  });
  const [leaderboard, setLeaderboard] = useState<LeaderboardHouse[]>([]);
  const [events, setEvents] = useState<PointEventRow[]>([]);
  const [school, setSchool] = useState<SchoolView | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [isBusy, setIsBusy] = useState(false);

  // GUIDE: This calculates the current wallet's school PDA so both reads and writes use the same on-chain address.
  const schoolAddress = useMemo(() => {
    if (!program || !publicKey) return null;
    return schoolPda(publicKey, program.programId);
  }, [program, publicKey]);

  // GUIDE: This lookup turns event house addresses into friendly names for the Recent events list.
  const houseNameByAddress = useMemo(
    () => new Map(leaderboard.map((house) => [house.address, house.name])),
    [leaderboard],
  );

  // GUIDE: This fetches every `House` account for one school. The `memcmp` filter checks the stored `school` field.
  // GUIDE: Offset 8 skips Anchor's discriminator, which is the small account-type tag stored before the account fields.
  const loadLeaderboard = useCallback(
    async (targetSchool: PublicKey) => {
      if (!program) return [];

      const houses = await program.account.house.all([
        { memcmp: { offset: 8, bytes: targetSchool.toBase58() } },
      ]);

      return houses
        .map((house) => ({
          address: house.publicKey.toBase58(),
          name: house.account.name,
          points: house.account.points.toNumber(),
        }))
        .sort((a, b) => b.points - a.points);
    },
    [program],
  );

  // GUIDE: This fetches every `PointEvent` account for one school so the UI can show the history table.
  const loadEvents = useCallback(
    async (targetSchool: PublicKey) => {
      if (!program) return [];

      const pointEvents = await program.account.pointEvent.all([
        { memcmp: { offset: 8, bytes: targetSchool.toBase58() } },
      ]);

      return pointEvents
        .map((event) => ({
          delta: event.account.pointsDelta.toNumber(),
          house: event.account.house.toBase58(),
          index: event.account.eventIndex.toNumber(),
          professor: event.account.professor,
          reason: event.account.reason,
        }))
        .sort((a, b) => b.index - a.index);
    },
    [program],
  );

  // GUIDE: This is the main read path. It fetches the school, houses, and events, then updates React state for display.
  const refreshSchool = useCallback(
    async (targetSchool = schoolAddress) => {
      if (!program || !targetSchool) {
        setSchool(null);
        setLeaderboard([]);
        setEvents([]);
        return;
      }

      try {
        const schoolAccount = await program.account.school.fetch(targetSchool);
        const [nextLeaderboard, nextEvents] = await Promise.all([
          loadLeaderboard(targetSchool),
          loadEvents(targetSchool),
        ]);

        setSchool({
          eventCount: schoolAccount.eventCount.toString(),
          houseCount: schoolAccount.houseCount,
          isClosed: schoolAccount.isClosed,
          name: schoolAccount.name,
          winningHouse: schoolAccount.winningHouse.toBase58(),
        });
        setLeaderboard(nextLeaderboard);
        setEvents(nextEvents);
      } catch {
        setSchool(null);
        setLeaderboard([]);
        setEvents([]);
      }
    },
    [loadEvents, loadLeaderboard, program, schoolAddress],
  );

  // GUIDE: When the wallet or program changes, refresh after render so the page shows the latest account data.
  useEffect(() => {
    const refresh = window.setTimeout(() => {
      void refreshSchool();
    }, 0);

    return () => window.clearTimeout(refresh);
  }, [refreshSchool]);

  // GUIDE: This write path creates the school account by calling `initialize_school` in `programs/wizard_school_dapp/src/lib.rs`.
  async function initSchool(name: string) {
    if (!program || !publicKey) {
      setStatus({ kind: "error", message: "Connect a devnet wallet first." });
      return;
    }

    if (school) {
      setStatus({
        kind: "error",
        message: "School already initialized for this wallet. Create houses next.",
      });
      return;
    }

    try {
      setIsBusy(true);
      const nextSchool = schoolPda(publicKey, program.programId);
      // GUIDE: `program.methods.initializeSchool` comes from the IDL generated by Anchor.
      const sig = await program.methods
        .initializeSchool(name.trim())
        .accountsPartial({ school: nextSchool, authority: publicKey })
        .rpc();

      setStatus({
        kind: "success",
        message: "School created.",
        signature: sig,
      });
      await refreshSchool(nextSchool);
    } catch (error) {
      setStatus({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  // GUIDE: This write path creates a house PDA and calls `create_house` in the Rust program.
  async function createHouse(name: string) {
    if (!program || !publicKey || !schoolAddress) {
      setStatus({ kind: "error", message: "Create or load a school first." });
      return;
    }

    try {
      setIsBusy(true);
      const house = housePda(schoolAddress, name.trim(), program.programId);
      // GUIDE: The account names here must match the `CreateHouse` accounts struct in `programs/wizard_school_dapp/src/lib.rs`.
      const sig = await program.methods
        .createHouse(name.trim())
        .accountsPartial({ school: schoolAddress, house, authority: publicKey })
        .rpc();

      setHouseName("");
      setStatus({
        kind: "success",
        message: "House created.",
        signature: sig,
      });
      await refreshSchool(schoolAddress);
    } catch (error) {
      setStatus({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  // GUIDE: This write path awards or deducts points, creates a point event, then refreshes the leaderboard and history.
  async function changePoints() {
    if (!program || !publicKey || !schoolAddress) {
      setStatus({ kind: "error", message: "Create or load a school first." });
      return;
    }

    if (school?.isClosed) {
      setStatus({
        kind: "error",
        message: "Closed: the competition is closed; no further point changes.",
      });
      return;
    }

    const amount = Number(pointForm.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      setStatus({ kind: "error", message: "Enter a positive whole number." });
      return;
    }

    try {
      setIsBusy(true);
      // GUIDE: The current `eventCount` tells the frontend which event PDA the program expects next.
      const schoolAccount = await program.account.school.fetch(schoolAddress);
      const event = eventPda(
        schoolAddress,
        schoolAccount.eventCount,
        program.programId,
      );
      const house = housePda(
        schoolAddress,
        pointForm.houseName.trim(),
        program.programId,
      );
      // GUIDE: The same form calls either `award_points` or `deduct_points` depending on the selected action.
      const method =
        pointForm.kind === "award"
          ? program.methods.awardPoints
          : program.methods.deductPoints;
      const sig = await method(new BN(amount), pointForm.reason, pointForm.professor)
        .accountsPartial({ school: schoolAddress, house, event, authority: publicKey })
        .rpc();

      setStatus({
        kind: "success",
        message: `${pointForm.kind === "award" ? "Awarded" : "Deducted"} points.`,
        signature: sig,
      });
      await refreshSchool(schoolAddress);
    } catch (error) {
      setStatus({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  // GUIDE: This write path closes the competition by passing the current top leaderboard house as `winning_house`.
  async function closeCompetition() {
    if (!program || !publicKey || !schoolAddress) {
      setStatus({ kind: "error", message: "Create or load a school first." });
      return;
    }

    const leader = leaderboard[0];
    if (!leader) {
      setStatus({ kind: "error", message: "Create a house before closing." });
      return;
    }

    try {
      setIsBusy(true);
      const winningHouse = housePda(schoolAddress, leader.name, program.programId);
      const sig = await program.methods
        .closeCompetition()
        .accountsPartial({
          school: schoolAddress,
          winningHouse,
          authority: publicKey,
        })
        .rpc();

      setStatus({
        kind: "success",
        message: `${leader.name} won. Competition closed.`,
        signature: sig,
      });
      await refreshSchool(schoolAddress);
    } catch (error) {
      setStatus({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  // GUIDE: The program stores the winner as an address, and this converts it back to a name if the house is loaded.
  const winningHouseName = school
    ? houseNameByAddress.get(school.winningHouse)
    : null;

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-8 text-white">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/30 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.3em] text-violet-300">
              Wizard School
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              House points dashboard
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300">
              Connect a devnet wallet, initialize your school, then create
              houses and record awards or deductions.
            </p>
          </div>
          <WalletMultiButton />
        </header>

        {/* GUIDE: This status card shows transaction success, transaction links, and Anchor validation failures. */}
        {status ? (
          <div
            className={`rounded-2xl border p-4 text-sm ${
              status.kind === "success"
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-100"
                : "border-rose-400/30 bg-rose-400/10 text-rose-100"
            }`}
          >
            <p>{status.message}</p>
            {status.signature ? (
              <a
                className="mt-2 inline-block font-medium underline underline-offset-4"
                href={explorerTx(status.signature)}
                rel="noreferrer"
                target="_blank"
              >
                View transaction
              </a>
            ) : null}
          </div>
        ) : null}

        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          {/* GUIDE: This form starts the app by creating the school account for the connected wallet. */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-xl font-semibold">Initialize school</h2>
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                void initSchool(schoolName);
              }}
            >
              <label className="text-sm text-zinc-300" htmlFor="school-name">
                School name
              </label>
              <input
                className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                id="school-name"
                maxLength={50}
                onChange={(event) => setSchoolName(event.target.value)}
                placeholder="Wizard School"
                value={schoolName}
              />
              <button
                className="rounded-xl bg-violet-500 px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isBusy || !program || !publicKey || Boolean(school)}
                type="submit"
              >
                {school ? "School already initialized" : "Initialize school"}
              </button>
            </form>

            {/* GUIDE: This block shows the loaded school summary from the on-chain `School` account. */}
            <div className="mt-6 rounded-2xl bg-black/20 p-4 text-sm text-zinc-300">
              <p>
                School PDA:{" "}
                <span className="font-mono text-zinc-100">
                  {schoolAddress ? shortKey(schoolAddress.toBase58()) : "Connect wallet"}
                </span>
              </p>
              <p className="mt-2">
                Status:{" "}
                <span className="text-zinc-100">
                  {school
                    ? school.isClosed
                      ? "Closed"
                      : "Open"
                    : "Not initialized"}
                </span>
              </p>
              {school ? (
                <p className="mt-2">
                  {school.name} has {school.houseCount} houses and{" "}
                  {school.eventCount} point events.
                </p>
              ) : null}
              {school?.isClosed ? (
                <p className="mt-2">
                  Winner:{" "}
                  <span className="text-zinc-100">
                    {winningHouseName ?? shortKey(school.winningHouse)}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          {/* GUIDE: The leaderboard reads `House` accounts and sorts by points in `loadLeaderboard`. */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">Leaderboard</h2>
              <button
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!schoolAddress || isBusy}
                onClick={() => void refreshSchool()}
                type="button"
              >
                Refresh
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
              {leaderboard.length ? (
                leaderboard.map((house, index) => (
                  <div
                    className="flex items-center justify-between border-b border-white/10 px-4 py-3 last:border-0"
                    key={house.address}
                  >
                    <div>
                      <p className="font-medium">
                        {index + 1}. {house.name}
                      </p>
                      <p className="font-mono text-xs text-zinc-500">
                        {shortKey(house.address)}
                      </p>
                    </div>
                    <p className="text-2xl font-semibold text-violet-200">
                      {house.points}
                    </p>
                  </div>
                ))
              ) : (
                <p className="px-4 py-8 text-center text-sm text-zinc-400">
                  No houses yet.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          {/* GUIDE: This form creates a new house account under the current school. */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-xl font-semibold">Create house</h2>
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                void createHouse(houseName);
              }}
            >
              <label className="text-sm text-zinc-300" htmlFor="house-name">
                House name
              </label>
              <input
                className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                id="house-name"
                maxLength={32}
                onChange={(event) => setHouseName(event.target.value)}
                placeholder="Phoenix"
                value={houseName}
              />
              <button
                className="rounded-xl bg-violet-500 px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isBusy || !school || school.isClosed || !houseName.trim()}
                type="submit"
              >
                Create house
              </button>
            </form>
          </div>

          {/* GUIDE: This form sends either an award or deduction and records the reason and professor in a `PointEvent`. */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-xl font-semibold">Award or deduct</h2>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                void changePoints();
              }}
            >
              <label className="flex flex-col gap-2 text-sm text-zinc-300">
                Action
                <select
                  className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                  onChange={(event) =>
                    setPointForm((current) => ({
                      ...current,
                      kind: event.target.value as "award" | "deduct",
                    }))
                  }
                  value={pointForm.kind}
                >
                  <option value="award">Award</option>
                  <option value="deduct">Deduct</option>
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm text-zinc-300">
                House
                <select
                  className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                  onChange={(event) =>
                    setPointForm((current) => ({
                      ...current,
                      houseName: event.target.value,
                    }))
                  }
                  value={pointForm.houseName}
                >
                  <option value="">Choose a house</option>
                  {leaderboard.map((house) => (
                    <option key={house.address} value={house.name}>
                      {house.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm text-zinc-300">
                Amount
                <input
                  className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                  min={1}
                  onChange={(event) =>
                    setPointForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  type="number"
                  value={pointForm.amount}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-zinc-300">
                Professor
                <input
                  className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                  maxLength={50}
                  onChange={(event) =>
                    setPointForm((current) => ({
                      ...current,
                      professor: event.target.value,
                    }))
                  }
                  placeholder="McGonagall"
                  value={pointForm.professor}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-zinc-300 sm:col-span-2">
                Reason
                <input
                  className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none ring-violet-400/40 focus:ring-2"
                  maxLength={100}
                  onChange={(event) =>
                    setPointForm((current) => ({
                      ...current,
                      reason: event.target.value,
                    }))
                  }
                  placeholder="Excellent spellwork"
                  value={pointForm.reason}
                />
              </label>
              <button
                className="rounded-xl bg-violet-500 px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                disabled={
                  isBusy ||
                  !school ||
                  school.isClosed ||
                  !pointForm.houseName ||
                  !pointForm.professor.trim() ||
                  !pointForm.reason.trim()
                }
                type="submit"
              >
                {school?.isClosed ? "Competition closed" : "Submit point change"}
              </button>
            </form>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          {/* GUIDE: Recent events are separate accounts, so the history can stay available even after totals change. */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-xl font-semibold">Recent events</h2>
            <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
              {events.length ? (
                events.map((event) => (
                  <div
                    className="border-b border-white/10 px-4 py-3 last:border-0"
                    key={event.index}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="font-medium">
                        {houseNameByAddress.get(event.house) ?? shortKey(event.house)}
                      </p>
                      <p
                        className={
                          event.delta >= 0
                            ? "font-semibold text-emerald-300"
                            : "font-semibold text-rose-300"
                        }
                      >
                        {event.delta >= 0 ? "+" : ""}
                        {event.delta}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-zinc-300">{event.reason}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Professor {event.professor} - event #{event.index}
                    </p>
                  </div>
                ))
              ) : (
                <p className="px-4 py-8 text-center text-sm text-zinc-400">
                  No point events yet.
                </p>
              )}
            </div>
          </div>

          {/* GUIDE: Closing stores the current leader and makes future point changes fail in the program. */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-xl font-semibold">Close competition</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-300">
              This passes the current leaderboard leader as `winningHouse` and
              disables future point changes.
            </p>
            <div className="mt-5 rounded-2xl bg-black/20 p-4 text-sm text-zinc-300">
              Current leader:{" "}
              <span className="text-zinc-100">
                {leaderboard[0]?.name ?? "No houses yet"}
              </span>
            </div>
            <button
              className="mt-4 w-full rounded-xl bg-rose-500 px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isBusy || !school || school.isClosed || !leaderboard.length}
              onClick={() => void closeCompetition()}
              type="button"
            >
              {school?.isClosed ? "Competition closed" : "Close competition"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
