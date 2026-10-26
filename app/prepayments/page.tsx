import { loadPrepaymentRegister } from "@/lib/prepaymentsServer";
import { monthEnd, monthLabel, monthStart } from "@/lib/amortisation";
import { today } from "@/lib/format";
import { AsAtMonthPicker } from "@/components/AsAtMonthPicker";
import { ExportButton } from "@/components/ExportButton";
import { PrepaymentRegisterReport } from "@/components/PrepaymentRegister";

export const dynamic = "force-dynamic";

export default async function PrepaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "")
    ? (sp.month as string)
    : today().slice(0, 7);
  const asAt = monthEnd(monthStart(`${month}-01`));
  const register = await loadPrepaymentRegister(asAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Prepayments</h1>
          <p className="text-sm text-neutral-500">
            Everything paid for in advance, itemised — {monthLabel(`${month}-01`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <AsAtMonthPicker month={month} basePath="/prepayments" />
          <ExportButton type="prepayments" params={{ month }} />
        </div>
      </div>

      {!register ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          Could not read the register. Try again in a moment.
        </p>
      ) : register.itemCount === 0 && register.unexplained.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          Nothing in prepayments as at {asAt}. A purchase joins the register once it
          is posted to one of the 13xx accounts.
        </p>
      ) : (
        <PrepaymentRegisterReport register={register} />
      )}
    </div>
  );
}
