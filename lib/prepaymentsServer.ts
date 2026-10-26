// Server-side loader for the prepayment register. Kept out of the route file so
// the page and the export both work from one reading of the data.

import { createAdminClient } from "./supabase/admin";
import { sumLines, type Net } from "./ledger";
import {
  buildPrepaymentRegister,
  type ChargeRow,
  type PrepaymentRegister,
} from "./prepayments";
import type { Account, Expense, JournalLine } from "./types";

const CHUNK = 200;

const isPrepaidAccount = (code: string) => /^13\d\d$/.test(code);

/**
 * Every prepayment and deposit on the books as at `asAt`.
 *
 * What makes something a prepayment here is that its purchase debited a 13xx
 * account — not its category or its type. That is the same fact the balance
 * sheet reports, so the register can be held against it.
 */
export async function loadPrepaymentRegister(
  asAt: string,
): Promise<PrepaymentRegister | null> {
  const supabase = createAdminClient();

  const { data: accountRows, error: accErr } = await supabase
    .from("accounts")
    .select("*")
    .order("sort_order");
  if (accErr || !accountRows) return null;
  const accounts = accountRows as Account[];

  const { data: journalRows, error: jErr } = await supabase
    .from("journals")
    .select("id, expense_id, entry_date, reverses")
    .lte("entry_date", asAt);
  if (jErr || !journalRows) return null;
  const journals = journalRows as {
    id: string;
    expense_id: string | null;
    entry_date: string;
    reverses: string | null;
  }[];

  const ids = journals.map((j) => j.id);
  const lines: JournalLine[] = [];
  for (let i = 0; i < ids.length; i += CHUNK) {
    const { data, error } = await supabase
      .from("journal_lines")
      .select("*")
      .in("journal_id", ids.slice(i, i + CHUNK));
    if (error) return null;
    lines.push(...((data ?? []) as JournalLine[]));
  }
  const balances: Record<string, Net> = sumLines(lines);

  // The purchase journal of each prepayment, and the 13xx account it debited.
  // A reversed purchase is not a prepayment, so those journals are skipped.
  const reversed = new Set(
    journals.map((j) => j.reverses).filter((r): r is string => !!r),
  );
  const prepaidByExpense = new Map<string, string>();
  for (const j of journals) {
    if (!j.expense_id || reversed.has(j.id)) continue;
    const debit = lines.find(
      (l) =>
        l.journal_id === j.id &&
        Number(l.debit) > 0 &&
        isPrepaidAccount(l.account_code),
    );
    if (debit && !prepaidByExpense.has(j.expense_id))
      prepaidByExpense.set(j.expense_id, debit.account_code);
  }
  if (prepaidByExpense.size === 0)
    return buildPrepaymentRegister([], [], accounts, balances, asAt);

  const expenseIds = [...prepaidByExpense.keys()];
  const expenses: Expense[] = [];
  for (let i = 0; i < expenseIds.length; i += CHUNK) {
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .in("id", expenseIds.slice(i, i + CHUNK));
    if (error) return null;
    expenses.push(...((data ?? []) as Expense[]));
  }

  // Every claimed month, including those still ahead of the reporting date —
  // the register needs them to work out when a term commenced.
  const charges: ChargeRow[] = [];
  for (let i = 0; i < expenseIds.length; i += CHUNK) {
    const { data, error } = await supabase
      .from("subscription_charges")
      .select("expense_id, period, amount")
      .in("expense_id", expenseIds.slice(i, i + CHUNK));
    if (error) return null;
    charges.push(...((data ?? []) as ChargeRow[]));
  }

  const items = expenses
    .map((e) => ({ expense: e, prepaidAccount: prepaidByExpense.get(e.id)! }))
    .filter((i) => !!i.prepaidAccount);

  return buildPrepaymentRegister(items, charges, accounts, balances, asAt);
}
