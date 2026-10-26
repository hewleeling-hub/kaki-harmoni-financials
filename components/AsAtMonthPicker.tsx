"use client";

import { useRouter } from "next/navigation";

/** Month picker for an "as at" statement — the register is drawn to month end. */
export function AsAtMonthPicker({
  month,
  basePath,
}: {
  month: string;
  basePath: string;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-neutral-500">
      As at end of
      <input
        type="month"
        value={month}
        onChange={(e) => router.push(`${basePath}?month=${e.target.value}`)}
        className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900"
      />
    </label>
  );
}
