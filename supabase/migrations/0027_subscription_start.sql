-- When a prepayment's term actually commences, which is not always the month it
-- was bought. The AdsHelper licence runs from 4 Jan 2026 but only reached the
-- books at incorporation in May; a renewal paid in advance commences after its
-- invoice date. Without this the term is taken from expense_date, which both
-- mis-rates the monthly charge and runs the release past the end of the term —
-- on that licence it would have released RM897.32 more than was ever paid.
--
-- The exact counterpart of depreciation_start on a fixed asset. Null falls back
-- to expense_date, so nothing already on the books changes meaning.
alter table expenses add column if not exists subscription_start date;

comment on column expenses.subscription_start is
  'First month of a prepayment''s term. Falls back to expense_date when null.';
