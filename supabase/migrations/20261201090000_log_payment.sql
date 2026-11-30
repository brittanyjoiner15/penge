-- Penge: atomic payment logging (Phase 5)
--
-- Logging a payment must insert the payment row AND update the debt's current
-- balance together — two separate client calls could half-fail and corrupt
-- progress. This RPC does both in one statement-set. It runs as the caller
-- (SECURITY INVOKER, the default), so the existing RLS policies enforce that
-- only the debt's owner can write; the explicit owner check just yields a
-- friendlier error than an RLS rejection.
--
-- The principal/interest split is derived here, server-side, as the single
-- source of truth (matching docs/data-model.md):
--   principal_portion = previous_balance - balance_after
--   interest_portion  = amount - principal_portion

create or replace function public.log_payment(
  _debt_id uuid,
  _amount numeric,
  _balance_after numeric,
  _note text default null
)
returns public.payments
language plpgsql
as $$
declare
  _prev numeric;
  _principal numeric;
  _interest numeric;
  _payment public.payments;
begin
  if not public.is_debt_owner(_debt_id) then
    raise exception 'Only the debt owner can log payments'
      using errcode = '42501';
  end if;

  select current_balance into _prev from public.debts where id = _debt_id;
  if _prev is null then
    raise exception 'Debt not found' using errcode = 'P0002';
  end if;

  if _amount < 0 then
    raise exception 'Payment amount cannot be negative' using errcode = '22023';
  end if;
  if _balance_after < 0 then
    raise exception 'New balance cannot be negative' using errcode = '22023';
  end if;
  if _balance_after > _prev then
    raise exception 'New balance cannot be higher than the current balance'
      using errcode = '22023';
  end if;

  _principal := _prev - _balance_after;
  if _principal > _amount then
    raise exception 'The balance dropped more than the amount paid — check the numbers'
      using errcode = '22023';
  end if;
  _interest := _amount - _principal;

  insert into public.payments (
    debt_id, amount, balance_after, principal_portion, interest_portion, note
  )
  values (
    _debt_id, _amount, _balance_after, _principal, _interest, nullif(_note, '')
  )
  returning * into _payment;

  update public.debts set current_balance = _balance_after where id = _debt_id;

  return _payment;
end;
$$;

revoke all on function public.log_payment(uuid, numeric, numeric, text) from public;
grant execute on function public.log_payment(uuid, numeric, numeric, text) to authenticated;
