import { rm } from "@/lib/format";
import { monthLabel } from "@/lib/amortisation";
import type {
  PrepaymentGroup,
  PrepaymentRegister,
  PrepaymentRow,
} from "@/lib/prepayments";

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00+08:00`).toLocaleDateString("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kuala_Lumpur",
  });
}

const KIND_LABEL: Record<PrepaymentGroup["kind"], string> = {
  term: "releases monthly over its term",
  timing: "paid in advance, charged in the month it covers",
  deposit: "refundable — held, not consumed",
};

function Item({ row }: { row: PrepaymentRow }) {
  return (
    <tr className="border-t border-neutral-100 align-top">
      <td className="whitespace-nowrap px-4 py-2 font-medium tabular-nums">
        {row.poNumber ?? "—"}
      </td>
      <td className="px-4 py-2">
        <span className="block">{row.description}</span>
        <span className="block text-xs text-neutral-500">{row.vendor}</span>
        {row.note && (
          <span className="mt-0.5 block text-xs text-amber-700">{row.note}</span>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-2 tabular-nums text-neutral-600">
        {fmtDate(row.paidDate)}
      </td>
      <td className="px-4 py-2 text-right tabular-nums">{rm(row.amount)}</td>
      <td className="whitespace-nowrap px-4 py-2 text-center text-xs text-neutral-500">
        {row.kind === "deposit"
          ? "refundable"
          : row.termMonths
            ? `${row.termMonths} m`
            : "no term"}
      </td>
      <td className="whitespace-nowrap px-4 py-2 text-center text-xs text-neutral-500">
        {row.commences && row.ends
          ? `${monthLabel(row.commences)} – ${monthLabel(row.ends)}`
          : "—"}
      </td>
      <td className="px-4 py-2 text-right tabular-nums text-neutral-600">
        {row.monthlyCharge ? rm(row.monthlyCharge) : "—"}
      </td>
      <td className="px-4 py-2 text-right tabular-nums">
        {row.released ? rm(row.released) : "—"}
        {row.termMonths && (
          <span className="ml-1 text-xs text-neutral-400">
            {row.monthsCharged}/{row.termMonths}
          </span>
        )}
      </td>
      <td className="px-4 py-2 text-right font-medium tabular-nums">
        {row.fullyReleased ? (
          <span className="text-neutral-400">{rm(row.balance)}</span>
        ) : (
          rm(row.balance)
        )}
      </td>
    </tr>
  );
}

function Group({ group }: { group: PrepaymentGroup }) {
  return (
    <>
      <tr className="bg-neutral-50">
        <td colSpan={9} className="px-4 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            {group.code} {group.name}
          </span>
          <span className="ml-2 text-xs text-neutral-400">
            {group.rows.length} {group.rows.length === 1 ? "item" : "items"} ·{" "}
            {KIND_LABEL[group.kind]}
          </span>
        </td>
      </tr>
      {group.rows.map((r) => (
        <Item key={r.id} row={r} />
      ))}
      <tr className="border-t border-neutral-200 bg-white font-semibold">
        <td className="px-4 py-2" colSpan={3}>
          {group.name} total
        </td>
        <td className="px-4 py-2 text-right tabular-nums">{rm(group.amount)}</td>
        <td colSpan={2} />
        <td className="px-4 py-2 text-right tabular-nums">
          {group.monthlyCharge ? rm(group.monthlyCharge) : "—"}
        </td>
        <td className="px-4 py-2 text-right tabular-nums">{rm(group.released)}</td>
        <td className="px-4 py-2 text-right tabular-nums">{rm(group.balance)}</td>
      </tr>
      {group.difference !== 0 && (
        <tr className="bg-red-50 text-xs">
          <td colSpan={8} className="px-4 py-1.5 text-red-700">
            Does not agree with the ledger — {group.code} holds{" "}
            {rm(group.ledgerBalance)}
          </td>
          <td className="px-4 py-1.5 text-right font-semibold tabular-nums text-red-700">
            {rm(group.difference)}
          </td>
        </tr>
      )}
    </>
  );
}

export function PrepaymentRegisterReport({
  register,
}: {
  register: PrepaymentRegister;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 px-5 py-4">
        <h2 className="text-lg font-semibold tracking-tight">Prepayment Register</h2>
        <p className="text-sm text-neutral-500">
          {register.itemCount} items as at {fmtDate(register.asAt)} · paid{" "}
          {rm(register.amount)} · charged {rm(register.released)} · carried forward{" "}
          {rm(register.balance)}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[60rem] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">PO</th>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium">Paid</th>
              <th className="px-4 py-3 text-right font-medium">Amount</th>
              <th className="px-4 py-3 text-center font-medium">Term</th>
              <th className="px-4 py-3 text-center font-medium">Period covered</th>
              <th className="px-4 py-3 text-right font-medium">Per month</th>
              <th className="px-4 py-3 text-right font-medium">Charged to date</th>
              <th className="px-4 py-3 text-right font-medium">Carried forward</th>
            </tr>
          </thead>
          <tbody>
            {register.groups.map((g) => (
              <Group key={g.code} group={g} />
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-neutral-300 text-base font-bold">
              <td className="px-4 py-3" colSpan={3}>
                Total prepayments and deposits
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.amount)}
              </td>
              <td colSpan={2} />
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.monthlyCharge)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.released)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.balance)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="space-y-2 border-t border-neutral-200 px-5 py-3 text-xs">
        {register.agreesWithLedger ? (
          <p className="text-emerald-700">
            Agrees with the ledger: {rm(register.ledgerBalance)} across the 13xx
            prepayment and deposit accounts.
          </p>
        ) : (
          <p className="font-semibold text-red-700">
            Does not agree with the ledger — register {rm(register.balance)} against{" "}
            {rm(register.ledgerBalance)} in the 13xx accounts, out by{" "}
            {rm(register.difference)}.
          </p>
        )}

        {register.unexplained.length > 0 && (
          <p className="text-amber-700">
            Prepaid balances with no item behind them:{" "}
            {register.unexplained
              .map((u) => `${u.code} ${u.name} ${rm(u.balance)}`)
              .join(", ")}
            . These were posted by journal rather than through a purchase, so there
            is nothing to itemise.
          </p>
        )}

        <p className="text-neutral-400">
          A term releases straight line over the months it covers, charged from the
          month the term commenced — which is not always the month it was bought.
          Months falling before the business opened on 11 September 2026 were all
          charged in September, the first trading month, so an item can read ahead
          of its straight-line schedule; where it does, the row says by how much.
          Charged to date is what has actually been posted, not what a schedule
          says should have been.
        </p>
      </div>
    </div>
  );
}
