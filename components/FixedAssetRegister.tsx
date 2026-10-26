import { rm } from "@/lib/format";
import { monthLabel } from "@/lib/amortisation";
import type { AssetClass, AssetRow, FixedAssetRegister } from "@/lib/fixedAssets";

// DD Mmm YYYY — the way an invoice date is read back.
function fmtDate(d: string) {
  return new Date(`${d}T12:00:00+08:00`).toLocaleDateString("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kuala_Lumpur",
  });
}

function Difference({ amount }: { amount: number }) {
  if (amount === 0) return <span className="text-neutral-300">—</span>;
  return <span className="font-semibold text-red-600">{rm(amount)}</span>;
}

function AssetLine({ row }: { row: AssetRow }) {
  return (
    <tr className="border-t border-neutral-100 align-top">
      <td className="whitespace-nowrap px-4 py-2 font-medium tabular-nums">
        {row.poNumber ?? "—"}
      </td>
      <td className="px-4 py-2">
        <span className="block">{row.description}</span>
        <span className="block text-xs text-neutral-500">
          {row.vendor}
          {row.selfCertified && " · self-certified"}
          {!row.selfCertified && !row.hasReceipt && " · no invoice attached"}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-2 tabular-nums text-neutral-600">
        {fmtDate(row.purchaseDate)}
      </td>
      <td className="px-4 py-2 text-right tabular-nums">{rm(row.cost)}</td>
      <td className="whitespace-nowrap px-4 py-2 text-center tabular-nums text-neutral-500">
        {row.lifeMonths / 12 === Math.round(row.lifeMonths / 12)
          ? `${row.lifeMonths / 12} yr`
          : `${row.lifeMonths} m`}
      </td>
      <td className="whitespace-nowrap px-4 py-2 text-center text-xs text-neutral-500">
        {monthLabel(row.startDate)}
      </td>
      <td className="px-4 py-2 text-right tabular-nums text-neutral-600">
        {row.monthlyCharge ? rm(row.monthlyCharge) : "—"}
      </td>
      <td className="px-4 py-2 text-right tabular-nums">
        {rm(row.accumulated)}
        <span className="ml-1 text-xs text-neutral-400">
          {row.monthsCharged}/{row.lifeMonths}
        </span>
      </td>
      <td className="px-4 py-2 text-right font-medium tabular-nums">
        {row.fullyDepreciated ? (
          <span className="text-neutral-400">{rm(row.netBookValue)}</span>
        ) : (
          rm(row.netBookValue)
        )}
      </td>
    </tr>
  );
}

function ClassBlock({ cls }: { cls: AssetClass }) {
  const ties = cls.costDifference === 0 && cls.accumulatedDifference === 0;
  return (
    <>
      <tr className="bg-neutral-50">
        <td colSpan={9} className="px-4 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            {cls.code} {cls.name}
          </span>
          <span className="ml-2 text-xs text-neutral-400">
            {cls.rows.length} {cls.rows.length === 1 ? "asset" : "assets"} · written
            down through {cls.accumulatedCode}, charged to {cls.expenseCode}
          </span>
        </td>
      </tr>
      {cls.rows.map((r) => (
        <AssetLine key={r.id} row={r} />
      ))}
      <tr className="border-t border-neutral-200 bg-white font-semibold">
        <td className="px-4 py-2" colSpan={3}>
          {cls.name} total
        </td>
        <td className="px-4 py-2 text-right tabular-nums">{rm(cls.cost)}</td>
        <td colSpan={2} />
        <td className="px-4 py-2 text-right tabular-nums">{rm(cls.monthlyCharge)}</td>
        <td className="px-4 py-2 text-right tabular-nums">{rm(cls.accumulated)}</td>
        <td className="px-4 py-2 text-right tabular-nums">{rm(cls.netBookValue)}</td>
      </tr>
      {!ties && (
        <tr className="bg-red-50 text-xs">
          <td colSpan={3} className="px-4 py-1.5 text-red-700">
            Does not agree with the ledger
          </td>
          <td className="px-4 py-1.5 text-right tabular-nums text-red-700">
            <Difference amount={cls.costDifference} />
          </td>
          <td colSpan={3} />
          <td className="px-4 py-1.5 text-right tabular-nums text-red-700">
            <Difference amount={cls.accumulatedDifference} />
          </td>
          <td />
        </tr>
      )}
    </>
  );
}

export function FixedAssetRegisterReport({
  register,
}: {
  register: FixedAssetRegister;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 px-5 py-4">
        <h2 className="text-lg font-semibold tracking-tight">Fixed Asset Register</h2>
        <p className="text-sm text-neutral-500">
          {register.assetCount} assets as at {fmtDate(register.asAt)} · cost{" "}
          {rm(register.cost)} · written off {rm(register.accumulated)} · net book value{" "}
          {rm(register.netBookValue)}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">PO</th>
              <th className="px-4 py-3 font-medium">Asset</th>
              <th className="px-4 py-3 font-medium">Purchased</th>
              <th className="px-4 py-3 text-right font-medium">Cost</th>
              <th className="px-4 py-3 text-center font-medium">Life</th>
              <th className="px-4 py-3 text-center font-medium">From</th>
              <th className="px-4 py-3 text-right font-medium">Per month</th>
              <th className="px-4 py-3 text-right font-medium">Accum. depn</th>
              <th className="px-4 py-3 text-right font-medium">Net book value</th>
            </tr>
          </thead>
          <tbody>
            {register.classes.map((cls) => (
              <ClassBlock key={cls.code} cls={cls} />
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-neutral-300 text-base font-bold">
              <td className="px-4 py-3" colSpan={3}>
                Total fixed assets
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{rm(register.cost)}</td>
              <td colSpan={2} />
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.monthlyCharge)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.accumulated)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {rm(register.netBookValue)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="space-y-2 border-t border-neutral-200 px-5 py-3 text-xs">
        {register.agreesWithLedger ? (
          <p className="text-emerald-700">
            Agrees with the ledger: cost {rm(register.ledgerCost)} in the 15xx accounts
            and {rm(register.ledgerAccumulated)} of accumulated depreciation in the
            16xx accounts.
          </p>
        ) : (
          <p className="font-semibold text-red-700">
            Does not agree with the ledger — cost out by{" "}
            {rm(register.costDifference)} (register {rm(register.cost)} against{" "}
            {rm(register.ledgerCost)}) and accumulated depreciation out by{" "}
            {rm(register.accumulatedDifference)} (register {rm(register.accumulated)}{" "}
            against {rm(register.ledgerAccumulated)}). Post the months that are due on
            the Depreciation page, then check this again.
          </p>
        )}

        {register.unclassified.length > 0 && (
          <p className="text-amber-700">
            {register.unclassified.length} purchase
            {register.unclassified.length === 1 ? "" : "s"} with a useful life but no
            asset class yet, so not on the register:{" "}
            {register.unclassified
              .map((u) => `${u.poNumber ?? u.vendor} ${rm(u.cost)}`)
              .join(", ")}
            . Set the accumulated depreciation account on each to bring them in.
          </p>
        )}

        <p className="text-neutral-400">
          Straight line over each asset&apos;s useful life, charged from the month it
          was put to use — whole months, never pro-rated by day. Accumulated
          depreciation is recomputed from the register every time this page loads, so
          it cannot drift from the life or the start date. Cost is the original
          purchase price and never changes; net book value is cost less what has been
          written off.
        </p>
      </div>
    </div>
  );
}
