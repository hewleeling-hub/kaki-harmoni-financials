// The fixed asset register: every asset the business owns, itemised, with what
// it cost, what has been written off it so far and what it is still worth.
//
// This is a statement, not a posting tool — /depreciation is where the monthly
// entry gets raised. The two must agree, so both work from the same schedule in
// lib/depreciation.ts: accumulated depreciation here is the sum of every month
// of an asset's schedule up to the reporting date, never a stored running
// total. A figure that is recomputed cannot drift out of step with the life or
// the start date, and the register checks itself against the ledger below.

import { monthStart, round2 } from "./amortisation";
import { DEPRECIATION_ACCOUNTS_BY_ASSET, depreciationSchedule } from "./depreciation";
import type { Account, Expense } from "./types";
import type { Net } from "./ledger";

export type AssetRow = {
  id: string;
  poNumber: string | null;
  vendor: string;
  description: string;
  /** Invoice date — when the business bought it. */
  purchaseDate: string;
  cost: number;
  residual: number;
  lifeMonths: number;
  /** Month the charge begins — the month it was put to use, not bought. */
  startDate: string;
  /** This reporting month's charge, zero once the asset is fully written off. */
  monthlyCharge: number;
  accumulated: number;
  netBookValue: number;
  /** Months of the life already charged, and the life in full. */
  monthsCharged: number;
  fullyDepreciated: boolean;
  selfCertified: boolean;
  hasReceipt: boolean;
};

export type AssetClass = {
  /** Cost account, e.g. 1510. */
  code: string;
  name: string;
  accumulatedCode: string;
  expenseCode: string;
  rows: AssetRow[];
  cost: number;
  accumulated: number;
  netBookValue: number;
  monthlyCharge: number;
  /** What the ledger holds, so the register can be seen to agree with it. */
  ledgerCost: number;
  ledgerAccumulated: number;
  costDifference: number;
  accumulatedDifference: number;
};

export type FixedAssetRegister = {
  asAt: string;
  classes: AssetClass[];
  cost: number;
  accumulated: number;
  netBookValue: number;
  monthlyCharge: number;
  assetCount: number;
  ledgerCost: number;
  ledgerAccumulated: number;
  costDifference: number;
  accumulatedDifference: number;
  /** True when both totals agree with the ledger to the sen. */
  agreesWithLedger: boolean;
  /** Assets the register cannot place — no accumulated account chosen yet. */
  unclassified: { poNumber: string | null; vendor: string; cost: number }[];
};

/**
 * Accumulated account → the cost account it writes down.
 *
 * Inverted from the forward map so there is one definition of the pairing. The
 * register keys on the accumulated account rather than on the purchase
 * journal's debit line, because an asset reclassified after posting (an air
 * conditioner lifted out of the fit-out, say) is moved by its own journal and
 * the original purchase still points at the account it came from.
 */
const COST_ACCOUNT_BY_ACCUMULATED: Record<string, string> = Object.fromEntries(
  Object.entries(DEPRECIATION_ACCOUNTS_BY_ASSET).map(([cost, pair]) => [
    pair.accumulated,
    cost,
  ]),
);

const naturalDebit = (net: Net | undefined) => round2(net ? net.debit - net.credit : 0);
const naturalCredit = (net: Net | undefined) => round2(net ? net.credit - net.debit : 0);

/**
 * Build the register as at `asAt` (a date, inclusive — its whole month counts).
 *
 * `balances` is the cumulative ledger to the same date, used only to show that
 * the register agrees with the books; it never changes a figure here.
 */
export function buildFixedAssetRegister(
  assets: Expense[],
  accounts: Account[],
  balances: Record<string, Net>,
  asAt: string,
): FixedAssetRegister {
  const nameOf = new Map(accounts.map((a) => [a.code, a.name]));
  const limit = monthStart(asAt);

  const byClass = new Map<string, AssetRow[]>();
  const unclassified: FixedAssetRegister["unclassified"] = [];

  for (const e of assets) {
    const accumulated = e.accumulated_account;
    const costCode = accumulated ? COST_ACCOUNT_BY_ACCUMULATED[accumulated] : undefined;
    if (!costCode || !e.depreciation_months) {
      unclassified.push({
        poNumber: e.po_number,
        vendor: e.vendor,
        cost: round2(Number(e.amount)),
      });
      continue;
    }

    const startDate = e.depreciation_start || e.expense_date;
    const cost = round2(Number(e.amount));
    const residual = round2(Number(e.residual_value ?? 0));
    const schedule = depreciationSchedule(cost, residual, e.depreciation_months, startDate);
    const charged = schedule.filter((c) => c.period <= limit);
    const thisMonth = schedule.find((c) => c.period === limit);
    const accumulatedToDate = round2(charged.reduce((a, c) => a + c.amount, 0));

    const row: AssetRow = {
      id: e.id,
      poNumber: e.po_number,
      vendor: e.vendor,
      description: e.description || "—",
      purchaseDate: e.expense_date,
      cost,
      residual,
      lifeMonths: e.depreciation_months,
      startDate,
      monthlyCharge: round2(thisMonth?.amount ?? 0),
      accumulated: accumulatedToDate,
      netBookValue: round2(cost - accumulatedToDate),
      monthsCharged: charged.length,
      fullyDepreciated: charged.length >= schedule.length && schedule.length > 0,
      selfCertified: Boolean(e.self_certified),
      hasReceipt: Boolean(e.receipt_url),
    };

    const list = byClass.get(costCode) ?? [];
    list.push(row);
    byClass.set(costCode, list);
  }

  // Chart order, so the register reads down the balance sheet.
  const order = accounts
    .filter((a) => byClass.has(a.code))
    .map((a) => a.code);

  const classes: AssetClass[] = order.map((code) => {
    const rows = (byClass.get(code) ?? []).sort(
      (a, b) =>
        a.purchaseDate.localeCompare(b.purchaseDate) ||
        (a.poNumber ?? "").localeCompare(b.poNumber ?? ""),
    );
    const pair = DEPRECIATION_ACCOUNTS_BY_ASSET[code];
    const cost = round2(rows.reduce((a, r) => a + r.cost, 0));
    const accumulated = round2(rows.reduce((a, r) => a + r.accumulated, 0));
    const ledgerCost = naturalDebit(balances[code]);
    const ledgerAccumulated = naturalCredit(balances[pair.accumulated]);

    return {
      code,
      name: nameOf.get(code) ?? code,
      accumulatedCode: pair.accumulated,
      expenseCode: pair.expense,
      rows,
      cost,
      accumulated,
      netBookValue: round2(cost - accumulated),
      monthlyCharge: round2(rows.reduce((a, r) => a + r.monthlyCharge, 0)),
      ledgerCost,
      ledgerAccumulated,
      costDifference: round2(cost - ledgerCost),
      accumulatedDifference: round2(accumulated - ledgerAccumulated),
    };
  });

  const cost = round2(classes.reduce((a, c) => a + c.cost, 0));
  const accumulated = round2(classes.reduce((a, c) => a + c.accumulated, 0));
  const ledgerCost = round2(classes.reduce((a, c) => a + c.ledgerCost, 0));
  const ledgerAccumulated = round2(classes.reduce((a, c) => a + c.ledgerAccumulated, 0));
  const costDifference = round2(cost - ledgerCost);
  const accumulatedDifference = round2(accumulated - ledgerAccumulated);

  return {
    asAt,
    classes,
    cost,
    accumulated,
    netBookValue: round2(cost - accumulated),
    monthlyCharge: round2(classes.reduce((a, c) => a + c.monthlyCharge, 0)),
    assetCount: classes.reduce((a, c) => a + c.rows.length, 0),
    ledgerCost,
    ledgerAccumulated,
    costDifference,
    accumulatedDifference,
    agreesWithLedger: costDifference === 0 && accumulatedDifference === 0,
    unclassified,
  };
}
