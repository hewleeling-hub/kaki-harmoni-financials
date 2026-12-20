// Turning a purchase into a double entry.
//
// Every purchase is the same shape of entry: debit what you bought, credit
// where the money came from.
//
//   Dr  expense (or fixed asset)      amount
//       Cr  source of funds                   amount
//
// The mappings below are SUGGESTIONS, not rules. A wrong account silently
// misstates the books, so anything ambiguous returns null and the UI makes the
// user choose before it will post.

import { amortisationSchedule } from "./amortisation";
import type { Expense } from "./types";

/**
 * Where the money came from, by payer.
 *
 * The three owners each have their own director-loan account — the company owes
 * that specific person, and netting them together would hide who is owed what.
 *   MG  = Goh Hian Gek
 *   HLL = Hew Lee Ling
 *   KY  = Yap Sau Yong
 */
export const SOURCE_ACCOUNT_BY_PAYER: Record<string, string> = {
  petty_cash: "1120", // Petty Cash
  owner_mg: "2210", // Director Loan - Goh Hian Gek
  owner_hll: "2220", // Director Loan - Hew Lee Ling
  owner_ky: "2230", // Director Loan - Yap Sau Yong
  creditor: "2110", // Accounts Payable
  staff_card: "2190", // Other Payables (legacy payer)
  personal: "2190", // Other Payables (legacy payer)
  // 'company' is deliberately absent: paid from the bank or from cash on hand
  // are different accounts and the payer alone doesn't say which.
};

/** What was bought — fixed assets, by asset class. */
const ASSET_ACCOUNT_BY_CATEGORY: Record<string, string> = {
  kitchen_equipment: "1530", // Café Equipment
  // Spa machines and the water filters that feed them are bought together and
  // counted as one class. Both sit in 1520; a filter bought on its own for the
  // café would belong in 1540 Water System Equipment instead.
  spa_machine_and_water_filter: "1520", // Wellness Equipment
  spa_machine: "1520", // legacy key, before water filters were folded in
  furniture_and_fittings: "1510", // Furniture and Fittings
  office_equipment: "1560", // Computer and Office Equipment
  computer: "1560",
  printer: "1560",
  shop_renovation: "1590", // Renovation and Fit-Out
  // Paid up front, so it buys coverage over a period rather than being spent
  // on the day — an asset until the months it covers have passed.
  subscription: "1350", // Prepaid Software Subscriptions
  // "prepayment" is deliberately unmapped: rent, insurance, licences, domains
  // and deposits each have their own prepaid account (1310–1370) and the word
  // alone doesn't say which, so the user picks when posting it.
  // electrical_equipment and other are ambiguous — could be air-conditioning,
  // POS, security or fit-out. Left for the user to pick.
};

/**
 * What was bought — a prepayment, by what it covers.
 *
 * These are current assets, not fixed ones: paid up front for a period and used
 * up as the months pass, so they sit in 13xx and are released to the P&L by the
 * Amortisation page rather than depreciated.
 */
export const PREPAID_ACCOUNT_BY_CATEGORY: Record<string, string> = {
  company_secretarial_and_office_address: "1380", // Prepaid Professional Fees
  subscription: "1350", // Prepaid Software Subscriptions
  rent: "1310", // Prepaid Rent
  insurance: "1320", // Prepaid Insurance
  licence: "1330", // Prepaid Licences
  domain_and_hosting: "1340", // Prepaid Domain and Hosting
  // "other" is left for the user to place — a prepayment that fits none of the
  // six is exactly the case where guessing would be wrong.
};

/**
 * What was bought — stock, by stock class. Inventory sits on the balance sheet
 * until it is consumed or sold, when it becomes cost of goods.
 */
export const STOCK_ACCOUNT_BY_CATEGORY: Record<string, string> = {
  coffee_beans: "1210", // Coffee Beans Inventory
  tea_and_beverage: "1220", // Tea and Beverage Inventory
  milk_and_chilled: "1230", // Milk and Chilled Ingredients Inventory
  food: "1240", // Food Inventory
  // Oils and bath salts go into the same soak and are counted together.
  essential_oils_and_salts: "1250", // Essential Oils Inventory
  retail_merchandise: "1260", // Retail Merchandise Inventory
  packaging: "1270", // Packaging Inventory
  operating_consumables: "1280", // Operating Consumables Inventory
  // "other" is left for the user to place — stock that fits none of the eight
  // is exactly the case where guessing would be wrong.
};

/** What was bought — running costs, by expense category. */
const EXPENSE_ACCOUNT_BY_CATEGORY: Record<string, string> = {
  wages: "6110", // Salaries and Wages
  rent: "6210", // Rent and Service Charges
  maintenance: "6280", // Repairs and Maintenance
  // Same account as a repair: both are the cost of keeping equipment
  // working, and splitting the P&L line would make the chart harder to
  // read without telling anyone anything the category itself does not.
  maintenance_consumables: "6280", // Repairs and Maintenance
  // Cups, lids, straws, serviettes, takeaway bags — bought on one receipt and
  // used up as the café serves, so they are a café cost of sales rather than
  // an overhead. Packaging bought in bulk and counted at a stock take goes to
  // the same account when the take relieves 1270, so both routes land on one
  // P&L line.
  cafe_consumables_and_packaging: "5240", // Café Consumables and Packaging
  // Thermal receipt rolls, printer paper, pens, files. An overhead, not a cost
  // of serving, so it sits in 64xx rather than with the café's cost of sales.
  office_supplies_and_stationery: "6410", // Office Supplies and Stationery
  // Chef caps, aprons, gloves, hairnets — worn by the people serving rather
  // than used on a customer, so they belong with the staff costs.
  hygiene_consumables: "6180", // Uniforms and Protective Items
  cleaning_supplies: "6260", // Cleaning Supplies
  // Towels are handed to a guest at the chair, so they are a direct cost of
  // the soak rather than an overhead.
  towels_and_linen: "5120", // Towels and Laundry - Direct
  // What gets used on a guest during a soak: the small plates the salts go in,
  // spray bottles, liners. Oils and salts themselves have their own account
  // (5110) and towels another (5120), so this is the rest.
  spa_consumables: "5130", // Spa Consumables
  wellness_consumables: "5130", // legacy key, before the account was renamed
  mobile_charges_and_internet: "6240", // Internet and Telephone
  // Billed month by month, so it is spent when charged — straight to the P&L.
  // The same account a prepaid subscription releases into, so a tool reads the
  // same however it was paid for.
  software_subscription: "6440", // Software and SaaS Subscriptions
  // Not a category of spending but a place to hold a purchase until its
  // invoice says what it was. Rows are expected to leave it.
  pending_classification: "6795", // Purchases Pending Classification
  // 6360 is the chart's home for non-capital visual material, which is what
  // shop decoration is. It sits under Sales and Marketing rather than
  // Premises because how the room looks is part of what is being sold —
  // say the word and it can have an account of its own instead.
  shop_decoration: "6360", // Signage and Temporary Promotional Materials
  marketing: "6310", // Digital Advertising
  transport: "6740", // Travel and Transport
  petrol: "6740",
  toll: "6740",
  meals: "6750", // Meals and Entertainment
  medical_expenses: "6190", // Medical Expenses
  ice_cream: "5234", // Ice Cream
  other: "6790", // Miscellaneous Administrative Expense
  // Deliberately unmapped, because the chart is more specific than the
  // category and guessing would misstate the P&L:
  //   utilities          → electricity and water are separate accounts (phone
  //                        and internet have their own category)
  //   supplies           → too broad now that cleaning, stationery, café and
  //                        wellness consumables each have their own category;
  //                        kept only so old rows still open
  //   cost_of_goods      → coffee / milk / food / packaging are separate
  //   operating_expenses → too broad to place
  //   equipment          → may be an asset rather than an expense
};

// Category is free text — the form lets the user type their own via "Other",
// so real rows carry things like "shop renovation" and "incorporation fees".
// Normalise before looking up so spacing and case don't decide the mapping.
function key(category: string): string {
  return category.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export type PostingSuggestion = {
  /** Account to debit — what was bought. Null when it must be chosen. */
  debitAccount: string | null;
  /** Account to credit — where the money came from. Null when it must be chosen. */
  creditAccount: string | null;
  /** Why a side was left blank, shown to the user. */
  notes: string[];
};

export function suggestPosting(expense: Expense): PostingSuggestion {
  const notes: string[] = [];
  const type = expense.expense_type;

  const k = key(expense.category);
  const debitAccount =
    type === "fixed_asset"
      ? (ASSET_ACCOUNT_BY_CATEGORY[k] ?? null)
      : type === "prepayment"
        ? (PREPAID_ACCOUNT_BY_CATEGORY[k] ?? null)
        : type === "stock"
          ? (STOCK_ACCOUNT_BY_CATEGORY[k] ?? null)
          : (EXPENSE_ACCOUNT_BY_CATEGORY[k] ?? null);

  if (!debitAccount) {
    const what = expense.category.replace(/_/g, " ");
    notes.push(
      type === "fixed_asset"
        ? `"${what}" could be several asset accounts — pick the right one.`
        : type === "prepayment"
          ? `"${what}" doesn't match one of the prepayment accounts — pick the right one.`
          : type === "stock"
            ? `"${what}" doesn't match one of the inventory accounts — pick the right one.`
            : `"${what}" covers several accounts in your chart — pick the right one.`,
    );
  }

  const creditAccount = SOURCE_ACCOUNT_BY_PAYER[expense.payer] ?? null;
  if (!creditAccount) {
    notes.push(
      expense.payer === "company"
        ? "Company-paid — choose whether it left the bank or cash on hand."
        : `No default account for payer "${expense.payer.replace(/_/g, " ")}".`,
    );
  }

  return { debitAccount, creditAccount, notes };
}

/** The reference a posted journal is filed under, tying it to the paperwork. */
export function postingReference(expense: Expense): string {
  return [expense.pv_number, expense.po_number].filter(Boolean).join(" / ");
}

export function postingMemo(expense: Expense): string {
  const what = expense.description || expense.category.replace(/_/g, " ");
  return `${expense.vendor} — ${what}`.slice(0, 300);
}

// ── subscriptions ───────────────────────────────────────────────────────────

/**
 * True when this purchase is paid up front for a period, so it is charged to
 * expenses over the months it covers rather than on the day it was bought —
 * a subscription, or any other prepayment (rent, insurance, a licence).
 */
export function isPrepaid(category: string, expenseType?: string): boolean {
  if (expenseType === "prepayment") return true;
  const k = key(category);
  return k === "subscription" || k === "prepayment";
}

export type Amortisation = {
  months: number;
  /** Charge per month, rounded to sen. */
  perMonth: number;
  /** First and last month the subscription covers, as YYYY-MM-DD. */
  startDate: string;
  endDate: string;
};

/**
 * How a prepaid subscription spreads across the months it covers.
 *
 * The term runs from the purchase date, so a 12-month subscription bought on
 * 2026-09-13 covers up to 2027-09-12 — the day before the anniversary, not the
 * anniversary itself.
 */
export function amortise(
  amount: number,
  months: number | null | undefined,
  startDate: string,
): Amortisation | null {
  const n = Number(months);
  if (!Number.isFinite(n) || n <= 0) return null;
  const start = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return null;

  // Adding months naively overflows: 31 Jan + 1 month becomes 3 March, because
  // 31 February doesn't exist and JS rolls forward. Move the month on the 1st,
  // then clamp the day to one that exists in the target month.
  const end = new Date(start);
  const day = start.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + n);
  const lastDayOfMonth = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(day, lastDayOfMonth));
  // The term covers up to the day before the anniversary.
  end.setUTCDate(end.getUTCDate() - 1);

  // One source of truth for the slices: the schedule that actually gets posted.
  // Its first month is the figure to show, since the odd sen go to the earliest
  // months — quoting a divided-and-rounded number instead would differ from
  // what the ledger ends up carrying.
  const schedule = amortisationSchedule(amount, n, startDate);
  if (!schedule.length) return null;

  return {
    months: n,
    perMonth: schedule[0].amount,
    startDate,
    endDate: end.toISOString().slice(0, 10),
  };
}

/**
 * Where a subscription's monthly slice is charged, by the prepaid account the
 * purchase was posted to.
 *
 * 1340 Prepaid Domain and Hosting is deliberately absent: a domain renewal
 * belongs in 6510 Domain Registration Fees and hosting in 6520 Web Hosting and
 * Cloud Services, and the prepaid account alone doesn't say which. The user
 * picks once and it is remembered on the purchase.
 */
export const AMORTISATION_ACCOUNT_BY_PREPAID: Record<string, string> = {
  "1350": "6440", // Prepaid Software Subscriptions → Software and SaaS Subscriptions
  "1310": "6210", // Prepaid Rent → Rent and Service Charges
  "1320": "6710", // Prepaid Insurance → Insurance Expense
  "1330": "6660", // Prepaid Licences → Business Licence and Permit Fees
  "1380": "6630", // Prepaid Professional Fees → Company Secretarial Fees
  // 1360 and 1370 are deposits, not prepayments: they come back rather than
  // being used up, so they are never amortised.
};

export function amortisationAccountForPrepaid(
  prepaidAccount: string | null | undefined,
): string | null {
  if (!prepaidAccount) return null;
  return AMORTISATION_ACCOUNT_BY_PREPAID[prepaidAccount] ?? null;
}

// ── stock takes ─────────────────────────────────────────────────────────────

/**
 * Where each stock class is charged when a stock take says it was consumed.
 *
 * Inventory (12xx) is relieved and cost of goods (5xxx) takes the charge:
 *   Dr 5210 Coffee Beans Used / Cr 1210 Coffee Beans Inventory
 *
 * Two classes are deliberately absent because the right account depends on how
 * the business actually uses them, and a wrong one misstates gross margin:
 *   essential_oils_and_salts → used in treatments (5110) or sold (5310)?
 *   operating_consumables  → cost of sales (5130) or general overhead?
 */
// Where a class is charged when a stock take relieves it. These must be
// postable leaf accounts: 5210, 5220 and 5230 are headers that subtotal the
// leaves beneath them, and a journal cannot be posted to a header.
export const COGS_ACCOUNT_BY_STOCK_CLASS: Record<string, string> = {
  coffee_beans: "5211", // Coffee Beans Used
  tea_and_beverage: "5222", // Beverage Ingredients
  milk_and_chilled: "5221", // Milk
  retail_merchandise: "5320", // Merchandise Sold - Cost
  packaging: "5240", // Café Consumables and Packaging
  // Food inventory covers bakery, ready-to-eat snacks and groceries alike, and
  // those are three separate accounts. Guessing between them would misstate the
  // product lines, so the account is left to be chosen on the take itself.
};

/** The inventory account a stock class sits in, for the credit side. */
export function inventoryAccountForStockClass(stockClass: string): string | null {
  return STOCK_ACCOUNT_BY_CATEGORY[key(stockClass)] ?? null;
}

export function cogsAccountForStockClass(stockClass: string): string | null {
  return COGS_ACCOUNT_BY_STOCK_CLASS[key(stockClass)] ?? null;
}
