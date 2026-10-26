-- One depreciation pair per asset class.
--
-- 1670 used to carry both POS and security equipment, and 6840/6850 each
-- carried two or three classes, so the balance sheet and the P&L both showed
-- fewer depreciation lines than the business has classes of asset. Splitting
-- them gives every class its own triple — cost 15X0, accumulated 16X0, charge
-- 68X0 — which is what lib/depreciation.ts now maps and what the fixed asset
-- register on /assets checks itself against.
--
-- Renames only narrow what a code means; no balance moves here. The September
-- charge was reversed and reposted across the new pairs in the ledger (JV-0348
-- and JV-0349), and the asset rows were repointed at the same time.

-- 1580 is wider than CCTV: smoke detectors and extinguishers sit here too.
update accounts set name = 'Security and Fire Equipment' where code = '1580';

update accounts
   set name = 'Accumulated Depreciation - POS and Payment Equipment'
 where code = '1670';

insert into accounts (code, name, account_type, normal_balance, parent_code, description,
                      is_postable, is_active, system_locked, statement_group, sort_order)
values ('1675', 'Accumulated Depreciation - Security and Fire Equipment',
        'contra_asset', 'credit', '1600',
        'Accumulated depreciation on 1580 Security and Fire Equipment (CCTV, smoke detectors, fire extinguishers)',
        true, true, false, 'balance_sheet', 1675)
on conflict (code) do update set name = excluded.name, description = excluded.description;

-- 6840 and 6850 each shed the classes they were doubling up on; 6860 moves from
-- renovation to computers so the 68X0 digits line up with 16X0 throughout.
update accounts set name = 'Depreciation - Water System Equipment'           where code = '6840';
update accounts set name = 'Depreciation - Air Conditioning and Ventilation' where code = '6850';
update accounts set name = 'Depreciation - Computer and Office Equipment'    where code = '6860';

insert into accounts (code, name, account_type, normal_balance, parent_code, description,
                      is_postable, is_active, system_locked, statement_group, sort_order)
values
 ('6870', 'Depreciation - POS and Payment Equipment', 'expense', 'debit', '6800',
  'Depreciation on 1570 POS and Payment Equipment', true, true, false, 'profit_loss', 6870),
 ('6875', 'Depreciation - Security and Fire Equipment', 'expense', 'debit', '6800',
  'Depreciation on 1580 Security and Fire Equipment', true, true, false, 'profit_loss', 6875),
 ('6880', 'Depreciation - Renovation and Fit-Out', 'expense', 'debit', '6800',
  'Depreciation on 1590 Renovation and Fit-Out', true, true, false, 'profit_loss', 6880)
on conflict (code) do update set name = excluded.name, description = excluded.description;
