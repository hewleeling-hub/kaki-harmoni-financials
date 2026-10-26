// The prepayment register: everything sitting in the 13xx accounts, itemised,
// with what was paid, how much of it has been charged to the P&L so far and how
// much is still carried forward.
//
// Three kinds of thing live here and the register keeps them apart, because
// only the first releases itself:
//
//   a term that releases monthly   a subscription, a licence, insurance
//   a timing prepayment            next month's rent, paid this month
//   a refundable deposit           money held by a landlord or a supplier
//
// Unlike the fixed asset register, released-to-date is read from the charges
// actually claimed rather than recomputed from the schedule. A charge is a
// posted fact; a schedule is only an intention, and the two legitimately differ
// here — months that fell before the business opened were all charged in
// September rather than in their own months. The register shows both and says
// so when they disagree, which is what a control is for.

import { monthStart, round2, spreadOverMonths } from "./amortisation";
import type { Account, Expense } from "./types";
import type { Net } from "./ledger";

/** Deposits are held against return, not consumed, so nothing releases them. */
const DEPOSIT_ACCOUNTS = new Set(["1360", "1370"]);

export type PrepaymentKind = "term" | "timing" | "deposit";

export type PrepaymentRow = {
  id: string;
  poNumber: string | null;
  vendor: string;
  description: string;
  /** Invoice date — when it was paid or became payable. */
  paidDate: string;
  amount: number;
  kind: PrepaymentKind;
  termMonths: number | null;
  /** First month of the term: the earliest month charged, else the paid month. */
  commences: string | null;
  /** Last month of the term, where there is one. */
  ends: string | null;
  /** The P&L account the monthly charge goes to. */
  chargeAccount: string | null;
  /** A full month's charge at this point in the term. */
  monthlyCharge: number;
  released: number;
  balance: number;
  monthsCharged: number;
  fullyReleased: boolean;
  /** What the schedule alone would have released by now, for comparison. */
  scheduleToDate: number;
  /** Set when the charges and the schedule disagree, with the reason. */
  note: string | null;
};

export type PrepaymentGroup = {
  code: string;
  name: string;
  kind: PrepaymentKind;
  rows: PrepaymentRow[];
  amount: number;
  released: number;
  balance: number;
  monthlyCharge: number;
  ledgerBalance: number;
  difference: number;
};

export type PrepaymentRegister = {
  asAt: string;
  groups: PrepaymentGroup[];
  amount: number;
  released: number;
  balance: number;
  monthlyCharge: number;
  itemCount: number;
  ledgerBalance: number;
  difference: number;
  agreesWithLedger: boolean;
  /** Prepaid balances in the ledger with no item behind them. */
  unexplained: { code: string; name: string; balance: number }[];
};

export type ChargeRow = { expense_id: string; period: string; amount: number };

/**
 * Build the register as at `asAt` (inclusive — its whole month counts).
 *
 * `items` pairs each prepayment with the 13xx account its purchase debited,
 * which is what decides the group; `balances` is the cumulative ledger to the
 * same date, used only for the tie-out.
 */
export function buildPrepaymentRegister(
  items: { expense: Expense; prepaidAccount: string }[],
  charges: ChargeRow[],
  accounts: Account[],
  balances: Record<string, Net>,
  asAt: string,
): PrepaymentRegister {
  const nameOf = new Map(accounts.map((a) => [a.code, a.name]));
  const limit = monthStart(asAt);

  const chargesByExpense = new Map<string, ChargeRow[]>();
  for (const c of charges) {
    const list = chargesByExpense.get(c.expense_id) ?? [];
    list.push(c);
    chargesByExpense.set(c.expense_id, list);
  }

  const byAccount = new Map<string, PrepaymentRow[]>();

  for (const { expense: e, prepaidAccount } of items) {
    const amount = round2(Number(e.amount));
    const term = e.subscription_months && e.subscription_months > 0
      ? e.subscription_months
      : null;
    const kind: PrepaymentKind = DEPOSIT_ACCOUNTS.has(prepaidAccount)
      ? "deposit"
      : term
        ? "term"
        : "timing";

    const mine = (chargesByExpense.get(e.id) ?? []).filter(
      (c) => monthStart(c.period) <= limit,
    );
    const released = round2(mine.reduce((a, c) => a + Number(c.amount), 0));
    // A nil claim is a guard against charging past the end of a term, not a
    // month of cost, so it does not count towards months charged.
    const monthsCharged = mine.filter((c) => Number(c.amount) > 0).length;

    // A term can commence before the invoice that brought it onto the books, so
    // the recorded start wins; failing that, the first month charged, and only
    // then the invoice date.
    const periods = (chargesByExpense.get(e.id) ?? [])
      .map((c) => monthStart(c.period))
      .sort();
    const commences = term
      ? monthStart(e.subscription_start || periods[0] || e.expense_date)
      : null;

    const schedule = term && commences
      ? spreadOverMonths(amount, term, commences)
      : [];
    const ends = schedule.length ? schedule[schedule.length - 1].period : null;
    const thisMonth = schedule.find((c) => c.period === limit);
    const scheduleToDate = round2(
      schedule.filter((c) => c.period <= limit).reduce((a, c) => a + c.amount, 0),
    );

    let note: string | null = null;
    if (kind === "term" && round2(released - scheduleToDate) !== 0) {
      const diff = round2(released - scheduleToDate);
      note =
        diff > 0
          ? `${diff.toFixed(2)} ahead of the straight-line schedule — months falling before the business opened were charged in September.`
          : `${Math.abs(diff).toFixed(2)} behind the straight-line schedule — months due have not been charged yet.`;
    } else if (kind === "term" && !term) {
      note = "No term recorded, so nothing will release.";
    }
    if (kind === "term" && released > amount) {
      note = `Released ${round2(released - amount).toFixed(2)} more than was paid — the term or the charges need correcting.`;
    }

    const row: PrepaymentRow = {
      id: e.id,
      poNumber: e.po_number,
      vendor: e.vendor,
      description: e.description || "—",
      paidDate: e.expense_date,
      amount,
      kind,
      termMonths: term,
      commences,
      ends,
      chargeAccount: e.amortisation_account ?? null,
      monthlyCharge: round2(thisMonth?.amount ?? 0),
      released,
      balance: round2(amount - released),
      monthsCharged,
      fullyReleased: round2(amount - released) === 0,
      scheduleToDate,
      note,
    };

    const list = byAccount.get(prepaidAccount) ?? [];
    list.push(row);
    byAccount.set(prepaidAccount, list);
  }

  // Chart order, so the register reads down the balance sheet.
  const codes = accounts.filter((a) => byAccount.has(a.code)).map((a) => a.code);

  const groups: PrepaymentGroup[] = codes.map((code) => {
    const rows = (byAccount.get(code) ?? []).sort(
      (a, b) =>
        a.paidDate.localeCompare(b.paidDate) ||
        (a.poNumber ?? "").localeCompare(b.poNumber ?? ""),
    );
    const amount = round2(rows.reduce((a, r) => a + r.amount, 0));
    const released = round2(rows.reduce((a, r) => a + r.released, 0));
    const balance = round2(amount - released);
    const net = balances[code];
    const ledgerBalance = round2(net ? net.debit - net.credit : 0);

    return {
      code,
      name: nameOf.get(code) ?? code,
      kind: DEPOSIT_ACCOUNTS.has(code)
        ? "deposit"
        : rows.some((r) => r.kind === "term")
          ? "term"
          : "timing",
      rows,
      amount,
      released,
      balance,
      monthlyCharge: round2(rows.reduce((a, r) => a + r.monthlyCharge, 0)),
      ledgerBalance,
      difference: round2(balance - ledgerBalance),
    };
  });

  // A prepaid account carrying a balance that no item accounts for.
  const unexplained = accounts
    .filter(
      (a) =>
        /^13\d\d$/.test(a.code) &&
        !byAccount.has(a.code) &&
        round2(
          balances[a.code] ? balances[a.code].debit - balances[a.code].credit : 0,
        ) !== 0,
    )
    .map((a) => ({
      code: a.code,
      name: a.name,
      balance: round2(balances[a.code].debit - balances[a.code].credit),
    }));

  const amount = round2(groups.reduce((a, g) => a + g.amount, 0));
  const released = round2(groups.reduce((a, g) => a + g.released, 0));
  const balance = round2(amount - released);
  const ledgerBalance = round2(
    groups.reduce((a, g) => a + g.ledgerBalance, 0) +
      unexplained.reduce((a, u) => a + u.balance, 0),
  );
  const difference = round2(balance - ledgerBalance);

  return {
    asAt,
    groups,
    amount,
    released,
    balance,
    monthlyCharge: round2(groups.reduce((a, g) => a + g.monthlyCharge, 0)),
    itemCount: groups.reduce((a, g) => a + g.rows.length, 0),
    ledgerBalance,
    difference,
    agreesWithLedger: difference === 0,
    unexplained,
  };
}
