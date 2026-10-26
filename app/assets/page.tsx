import { loadFixedAssetRegister } from "@/lib/fixedAssetsServer";
import { monthEnd, monthLabel, monthStart } from "@/lib/amortisation";
import { today } from "@/lib/format";
import { AsAtMonthPicker } from "@/components/AsAtMonthPicker";
import { ExportButton } from "@/components/ExportButton";
import { FixedAssetRegisterReport } from "@/components/FixedAssetRegister";

export const dynamic = "force-dynamic";

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "")
    ? (sp.month as string)
    : today().slice(0, 7);
  const asAt = monthEnd(monthStart(`${month}-01`));
  const register = await loadFixedAssetRegister(asAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fixed Assets</h1>
          <p className="text-sm text-neutral-500">
            Everything the business owns, itemised — {monthLabel(`${month}-01`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <AsAtMonthPicker month={month} basePath="/assets" />
          <ExportButton type="assets" params={{ month }} />
        </div>
      </div>

      {!register ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          Could not read the register. Try again in a moment.
        </p>
      ) : register.assetCount === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          Nothing on the register as at {asAt}. A purchase joins it once it has a
          useful life and an asset class — set both on the{" "}
          <a href="/depreciation" className="text-emerald-700 underline">
            Depreciation
          </a>{" "}
          page.
        </p>
      ) : (
        <FixedAssetRegisterReport register={register} />
      )}
    </div>
  );
}
