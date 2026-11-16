# Handover — bookkeeping state as at 16 November 2026

Read this first if you are picking up the books in a new session. It is the running
state of the *accounting work*, not the build plan — the build plan is the rest of
`/docs`, and `CLAUDE.md` holds the binding build and deploy rules.

---

## 1. Where the work happens

| | |
|---|---|
| **Repo** | `hewleeling-hub/kaki-harmoni-financials` — **this** repo, the finance app |
| **Not** | `hewleeling-hub/kaki-harmoni` — a separate spa/booking app. Accounting work does **not** go there |
| **Branch** | `main`. Vercel auto-deploys on push |
| **Live** | https://kaki-harmoni-financials.vercel.app |
| **Vercel project** | `prj_ZhdjclYM6erGqmMV21AK8ZpAtjnT` |
| **Supabase project ref** | **`fqrvuixpmcaggkhrcodd`** |

> ⚠️ **Use the right database.** A `.env.local` in the sibling `kaki-harmoni`
> repo points at a *different* Supabase project (`culjkdjmemhxxdxvrbyo`). That one
> holds no accounting data. Every query below is against `fqrvuixpmcaggkhrcodd`.

If a new session does not have this repo attached, attach it with `add_repo`
(owner `hewleeling-hub`, repo `kaki-harmoni-financials`) and clone it; the session
may open in the sibling repo by default.

**The schema is already applied.** Migrations `0001`–`0027` are live. Never re-run
`0001_init.sql` — the database holds real data. To change the schema, add a new
numbered migration and apply it.

---

## 2. The company

**AQUAHARMONI SDN. BHD.**, trading as **Kaki Harmoni** — SSM 202601020397 (1682494-V).
A 4-chair foot-spa café in the clubhouse of Desa Cindaimas Condominium,
Jalan Sekutu, off Jalan Klang Lama, 58200 Kuala Lumpur.

- Incorporated **18 May 2026**
- Opened for trade **11 September 2026**
- Two directors, who fund the business personally and reclaim:
  **MG** (Goh Hian Gek) and **HLL** (Hew Lee Ling)

---

## 3. Standing instructions from the owner — honour these

These were given explicitly and still stand. Quoted as said:

1. **"Don't touch the Sept accounts."** September is closed. Any correction to a
   September figure goes into the current month instead.
2. **"dont post the adjustments to the vercel/supabase live. keep them as manual
   adjustment"** — management-account adjustments are presented in the reporting
   pack, not journalised, unless asked.
3. **"dont post the interest element either"** — no imputed interest on the
   director loans.
4. **"no. i will only start recording wastage from today"** — no retrospective
   wastage entries.
5. **Never put secrets in frontend code**; deploy by git, never by Vercel CLI.
6. Commit as the owner's GitHub identity or Vercel blocks the deploy:
   ```
   git config user.email "238494399+hewleeling-hub@users.noreply.github.com"
   git config user.name  "hewleeling-hub"
   ```

**Working style to expect:** short, rapid instructions, often changing direction
mid-task ("sorry — increase it to…"). Amend in place and reissue rather than
building up reversal chains, *provided* nothing has been paid or filed yet.

---

## 4. Financial position as at 16 November 2026

Trial balance nets to **0.00**. Document numbers in use: **JV-0381**, **PO-0281**,
**PV-0275**.

### Balance sheet

| | RM |
|---|---:|
| Cash in Hand (1110) | **(1,399.20)** |
| Maybank Current Account (1130) | 40,075.68 |
| Coffee Beans Inventory (1210) | 360.00 |
| Essential Oils and Salts Inventory (1250) | 10,210.10 |
| Prepayments and deposits (13xx) | 12,643.08 |
| Fixed assets at cost (15xx) | 79,172.71 |
| Accumulated depreciation (16xx) | (1,725.20) |
| **Total assets** | **139,337.17** |
| Accounts Payable (2110) | 395.42 |
| Director Loan — MG (2210) | 146,874.04 |
| Director Loan — HLL (2220) | 25,974.37 |
| Share capital (3100) | **0.00** — see open item #2 |
| Accumulated loss | (33,906.66) |
| **Total liabilities and equity** | **139,337.17** |

The **negative cash float is not an error** — it is the five-plus weeks of October
and November takings that have not been entered yet (open item #1). The physical
till holds the cash.

### Profit and loss, inception to date

| | RM |
|---|---:|
| Revenue | 5,073.00 |
| Cost of sales | (9,701.32) |
| Operating expenses | (29,278.34) |
| **Loss** | **(33,906.66)** |

### Reimbursement claims outstanding

| Owed to | Claims | RM |
|---|---:|---:|
| Owner (MG) | 95 | 56,605.04 |
| Owner (HLL) | 124 | 29,042.97 |
| **Total** | **219** | **85,648.01** |

---

## 5. Open items, most urgent first

1. **October and November cash takings are unposted.** Five-plus weeks of trading.
   This is the single biggest gap: it blocks the cash-float reconciliation, October
   revenue, and the October management accounts. The `sales`, `sale_items` and
   `sessions` tables are all empty — takings have been going in by journal so far.
2. **Share capital was never booked.** MG's RM90,000 cash injection sits inside her
   director loan (2210) instead of 3100. September must not be touched, so the
   reclassification belongs in the current month.
3. **Prepayment amortisation stops at September.** `subscription_charges` has no
   October or November rows. October and November charges are due across insurance
   (1320), domain and hosting (1340), software (1350) and professional fees (1380).
   JTA (1380) alone is RM90/month × 2 behind.
4. **Depreciation stops at September.** No October or November charge. One month is
   roughly RM1,725 across the nine classes.
5. **Essential oils have never been counted.** RM10,210.10 sits in 1250 and was
   explicitly *not* counted at the October stock take. Count at the November stock
   take and value at **RM181.88 per bottle**.
6. **PV-0275, RM50.00** — the remainder owing on PO-0139, left open deliberately so
   it is easy to settle (see §8).
7. **PV-0255, RM14.10** — small cleaner remainder, still open.
8. Lower priority: a dedicated `5234 Ice Cream` account was offered and not taken
   up; the Siang Hin contract (260901–280831) has never been sighted; `expense_type`
   is inconsistent across asset rows (`fixed_asset` / `asset` / `expense`) — the
   registers deliberately do not rely on it.

---

## 6. Conventions that matter

**Chart of accounts — depreciation triples.** Nine asset classes, each with a
one-to-one cost / accumulated / expense triple. Set in `lib/depreciation.ts` as
`DEPRECIATION_ACCOUNTS_BY_ASSET`:

| Class | Cost | Accumulated | Expense |
|---|---|---|---|
| Furniture and Fittings | 1510 | 1610 | 6810 |
| Wellness Equipment | 1520 | 1620 | 6820 |
| Café Equipment | 1530 | 1630 | 6830 |
| Water System Equipment | 1540 | 1640 | 6840 |
| Air Conditioning and Ventilation | 1550 | 1650 | 6850 |
| Computer and Office Equipment | 1560 | 1660 | 6860 |
| POS and Payment Equipment | 1570 | 1670 | 6870 |
| Security and Fire Equipment | 1580 | **1675** | **6875** |
| Renovation and Fit-Out | 1590 | 1680 | 6880 |

**Document numbering.** `JV-` journals (`jv_number` UNIQUE), `PO-` purchases,
`PV-` reimbursement claims *and* payment vouchers — both draw on the one `PV-`
series, so a payment voucher consumes a number. A number raised then withdrawn is
recorded in `void_document_numbers`, whose `cause` CHECK accepts only
`'deleted'`, `'not_issued'`, `'unknown'` — nothing else.

**Reversals** are linked: `journals.reverses` → the original, and
`journals.reversed_by` ← set on the original. `journals.expense_id` is UNIQUE.

**`settled_at` is `timestamptz`.** Write `'YYYY-MM-DD 00:00:00+08'` and read back
with `at time zone 'Asia/Kuala_Lumpur'`, or dates drift a day.

**Allocating an amount over months** — use `spreadOverMonths` from
`lib/amortisation.ts`. It works in sen and **front-loads the odd sen** so the asset
or prepayment clears exactly to zero. Hand-rounding the quotient gives answers that
differ by a few sen from what the app shows; always use the helper.

**A term starts from `subscription_start`** where one is recorded, falling back to
the invoice date (migration `0027`). A term can legitimately start before the
invoice that brought it onto the books.

**Months before trading opened** were all charged in September, so a prepayment can
read *ahead* of its straight-line schedule. The register shows both the posted
charges and the schedule and says by how much they differ — that is deliberate, not
a bug to fix.

---

## 7. Code map

| Area | Files |
|---|---|
| Fixed asset register | `lib/fixedAssets.ts` (pure), `lib/fixedAssetsServer.ts`, `components/FixedAssetRegister.tsx`, `app/assets/page.tsx` |
| Prepayment register | `lib/prepayments.ts` (pure), `lib/prepaymentsServer.ts`, `components/PrepaymentRegister.tsx`, `app/prepayments/page.tsx` |
| Depreciation | `lib/depreciation.ts`, `lib/depreciationServer.ts`, `app/depreciation/page.tsx` |
| Amortisation | `lib/amortisation.ts`, `lib/amortisationServer.ts`, `app/amortisation/page.tsx`, `app/api/amortisation/route.ts` |
| Posting rules | `lib/posting.ts` — includes `COGS_ACCOUNT_BY_STOCK_CLASS`; 5210/5220/5230 are **headers**, post to the leaves (5211, 5221, 5222, 5240, 5320). `food` is deliberately unmapped (5231/5232/5233 need a human choice) |
| Stock take | `lib/stockTake.ts`, `lib/stockTakeServer.ts`, `app/stock-take/page.tsx` |
| Statements / reports | `lib/financialStatements.ts`, `lib/reports.ts`, `app/reports/page.tsx` |
| Vouchers | `lib/voucher.ts`, `lib/voucherPdf.ts`, `lib/journalVoucherPdf.ts`, `lib/amountInWords.ts` |

Both registers key assets and prepayments on **the account the purchase debited**
(and for assets, on `accumulated_account` rather than the purchase journal's debit,
because reclassifications are posted by separate journals). They do **not** use
`expense_type`, which is unreliable.

---

## 8. Recent history worth knowing

- **Depreciation was realigned** onto nine one-to-one triples and September was
  restated to **RM1,725.20** (JV-0347 reversed by JV-0348, replaced by JV-0349).
  **Gotcha:** the `depreciation_charges` table still totals only RM1,399.98 for
  September because the restatement went in by journal, not through the runner.
  **The ledger is the source of truth.** Do not re-run September depreciation — it
  would double-post, and September is closed anyway.
- **October stock take (JV-0375)** — 2 × 1 kg bags of Trismoka Crema counted,
  beans written down RM540 → RM360, RM180 to 5211. The oils line was carried at
  book value and explicitly noted as *not counted*.
- **AdsHelper** runs Jan–Dec 2026 via `subscription_start`; RM2,019.04 charged,
  RM672.99 left over Oct–Dec at RM224.33/month.
- **PO-0139** (September purchase notebook page, RM633.60) was settled in stages:
  PV-0122 RM113.50 on 19/10, then **PV-0274 RM470.10 on 16/11**, leaving **PV-0275
  RM50.00** open. PV-0274 was amended in place twice the same day
  (RM420.10 → RM450.00 → RM470.10) before payment.
- **PV-0273 was withdrawn.** It had been raised for RM400.00 against four June/July
  claims; JV-0379 was reversed by JV-0380, the four claims (PV-0175, PV-0235,
  PV-0196, PV-0172) stand open again, and PV-0273 is in `void_document_numbers`.
  A PDF of PV-0273 had already been sent to the owner, so the PV-0274 voucher
  carries a note telling them to destroy it.
- **A prepayment restatement was posted and then rejected** (JV-0351–0363, May–Aug
  amortisation swept into September). The owner said *"if the monthly charges have
  started since May, then leave it"*. All 13 journals were deleted and the numbers
  JV-0354–0363 recorded as void. Do not re-attempt that restatement.

---

## 9. Environment notes

- **The outbound proxy blocks `vercel.app` and `supabase.co`.** To read the live
  site use `mcp__Vercel__web_fetch_vercel_url`, not `curl` or `WebFetch`.
- **`openpyxl` is installed only for `/usr/bin/python3.13`**, not the default
  `python3` (3.11). Run spreadsheet builders as `/usr/bin/python3.13 -I script.py`.
- **PDFs** are produced as HTML + Playwright Chromium (`chromium.launch()`,
  `page.pdf()`), then verified with `pdftotext -layout`. Chromium and a matching
  Playwright are pre-installed; do not run `playwright install`.
- The Supabase MCP server occasionally times out on session start. Retry
  `ToolSearch` for it — it reconnects within a minute or so.

---

## 10. Suggested opening prompt for the new chat

> Read `docs/HANDOVER.md` in the kaki-harmoni-financials repo. The Supabase project
> is `fqrvuixpmcaggkhrcodd` — not the one in the sibling repo's `.env.local`.
> September is closed, so don't touch it. Start with the October and November cash
> takings, then run the October and November prepayment amortisation and
> depreciation, then the October management accounts.
