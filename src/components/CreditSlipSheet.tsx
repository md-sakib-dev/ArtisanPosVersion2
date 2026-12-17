import type { BillStoreInfo } from "../utils/billReceipt";

// ======================================================
// TYPES
// ======================================================

/** Everything printed on the refund credit slip. */
export interface CreditSlipData {
  creditSlipNo: string;
  name: string;
  phone: string;
  amount: number;
  /** Pre-formatted date & time, e.g. "11Aug 26 12:49:31 PM". */
  createdTime: string;
}

interface CreditSlipSheetProps {
  slip: CreditSlipData;
  storeInfo: BillStoreInfo;
}

// ======================================================
// HELPERS
// ======================================================

const money = (value: number): string => (Number(value) || 0).toFixed(2);

// ======================================================
// CREDIT SLIP SHEET
// ======================================================

/* The sheet itself is plain markup: the enclosing print job owns the page
   rules (`BillReceipt` for a sale). */
export default function CreditSlipSheet({
  slip,
  storeInfo,
}: CreditSlipSheetProps) {
  return (
    <div className="bill-slip-sheet bg-white px-3 py-4 text-[12px] leading-snug text-black">
      {/* HEADER */}

      <header className="text-center">
        <div className="flex justify-center">
          {storeInfo.logoUrl ? (
            <img
              src={storeInfo.logoUrl}
              alt={storeInfo.name ?? "Store logo"}
              className="h-10 w-auto object-contain"
            />
          ) : (
            <div className="flex h-10 items-center justify-center rounded-md border border-black px-3 text-base font-bold uppercase tracking-wide">
              {storeInfo.name ?? "Artisan"}
            </div>
          )}
        </div>

        <p className="mt-2 text-[11px] leading-snug">{storeInfo.address}</p>
        <p className="text-[11px]">Tel: {storeInfo.phone}</p>
      </header>

      <div className="bill-slip-hr my-2 border-t border-black" />

      {/* TITLE */}

      <h2 className="text-center text-sm font-bold tracking-wide">
        CREDIT SLIP REFUND
      </h2>

      <div className="bill-slip-hr my-2 border-t border-black" />

      {/* DETAILS */}

      <section className="space-y-1 text-[11px]">
        <div className="flex items-baseline justify-between gap-2">
          <span>Credit Slip Number:</span>
          <span className="font-semibold">{slip.creditSlipNo}</span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span>Name :</span>
          <span className="font-semibold">{slip.name || "-"}</span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span>Phone Number :</span>
          <span className="font-semibold tabular-nums">
            {slip.phone || "-"}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span>Amount :</span>
          <span className="font-bold tabular-nums">{money(slip.amount)}</span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span>Created Time :</span>
          <span className="font-semibold">{slip.createdTime}</span>
        </div>
      </section>

      <div className="bill-slip-hr my-2 border-t border-black" />

      {/* FOOTER */}

      <p className="text-center text-sm font-bold">
        Thank You for Shopping.
      </p>

      <p className="mt-1 text-center text-[9px] text-black/80">
        Software by White Services Technology. www.white.services
      </p>
    </div>
  );
}
