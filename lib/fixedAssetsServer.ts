// Server-side loader for the fixed asset register. Kept out of the route file
// so the page and the export both work from one reading of the data.

import { createAdminClient } from "./supabase/admin";
import { sumLines, type Net } from "./ledger";
import { buildFixedAssetRegister, type FixedAssetRegister } from "./fixedAssets";
import type { Account, Expense, JournalLine } from "./types";

// Supabase caps .in() lists, so walk the journals in chunks rather than
// silently truncating the ledger the register is checked against.
const CHUNK = 200;

/**
 * Every asset in the register, as at `asAt`.
 *
 * An asset qualifies by carrying a useful life and an accumulated depreciation
 * account — not by its expense_type, which has drifted over the months as
 * purchases were reclassified ("asset", "fixed_asset" and even "expense" all
 * hold assets now). The two depreciation fields are what the monthly charge
 * actually keys on, so they are the honest test of what is on the register.
 */
export async function loadFixedAssetRegister(
  asAt: string,
): Promise<FixedAssetRegister | null> {
  const supabase = createAdminClient();

  const { data: accountRows, error: accErr } = await supabase
    .from("accounts")
    .select("*")
    .order("sort_order");
  if (accErr || !accountRows) return null;
  const accounts = accountRows as Account[];

  const { data: assetRows, error: aErr } = await supabase
    .from("expenses")
    .select("*")
    .not("depreciation_months", "is", null)
    .lte("expense_date", asAt)
    .order("expense_date");
  if (aErr || !assetRows) return null;
  const assets = (assetRows as Expense[]).filter((e) => !e.subscription_months);

  // Cumulative ledger to the same date, for the tie-out against the books.
  const { data: journalRows, error: jErr } = await supabase
    .from("journals")
    .select("id")
    .lte("entry_date", asAt);
  if (jErr || !journalRows) return null;

  const ids = (journalRows as { id: string }[]).map((j) => j.id);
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

  return buildFixedAssetRegister(assets, accounts, balances, asAt);
}
