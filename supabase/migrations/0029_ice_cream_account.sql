-- Ice Cream split out of 5232 Snacks and Cookies (cost of sales, under 5230).
insert into accounts(user_id,code,name,account_type,normal_balance,parent_code,description,is_postable,is_active,system_locked,statement_group,sort_order)
select user_id,'5234','Ice Cream','expense','debit','5230','Ice cream purchases (Magnum, Cornetto, Wall''s etc.) for resale',true,true,false,'profit_loss',5234
from accounts where code='5232'
and not exists (select 1 from accounts where code='5234');
