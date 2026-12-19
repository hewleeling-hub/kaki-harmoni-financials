-- Medical fees (clinic consultation, treatment, medication) paid for a director
-- or staff member and charged to the company. Previously parked in 6790
-- Miscellaneous Administrative Expense; they now have an account of their own
-- so the P&L shows them as a line rather than hiding them in miscellaneous.
insert into accounts (code, name, account_type, normal_balance, parent_code, description, is_postable, is_active, system_locked, statement_group, sort_order)
select '6190', 'Medical Expenses', 'expense', 'debit', '6100',
       'Clinic consultation, treatment and medication fees charged to the company.',
       true, true, false, 'profit_loss', 6190
where not exists (select 1 from accounts where code = '6190');
