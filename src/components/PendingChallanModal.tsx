import { useEffect, useState } from "react";
import { AlertTriangle, FileText, Loader2, X } from "lucide-react";
import {
  getApprovedProductReturns,
  getProductReturnDetails,
  type ApprovedProductReturn,
  type ProductReturnDetail,
} from "../api/productReturnApi";
import { getProductByBarcode } from "../api/productApi";

// ======================================================
// TYPES
// ======================================================

/** One loaded challan line, as handed to the refund page. */
export interface PendingChallanLine {
  id: number;
  barcode: string;
  invoiceNo: string;
  productName: string;
  qty: number;
  unitPrice: number;
  /** Unit price with the line discount taken off. */
  unitPriceAfterDiscount: number;
  discountPercent: number;
  vatPercent: number;
  /** Per unit VAT after the line discount. */
  unitVatAfterDiscount: number;
}

/** A challan loaded from the list, ready to be filled into the refund. */
export interface PendingChallan {
  returnId: number;
  returnRequestNo: string;
  customerContactNumber: string;
  lines: PendingChallanLine[];
}

interface PendingChallanModalProps {
  open: boolean;
  onClose: () => void;
  /** Fired when a challan is pressed, with its products and customer phone. */
  onApply: (challan: PendingChallan) => void;
}

// ======================================================
// HELPERS
// ======================================================

const r2 = (value: number): number =>
  Math.round((Number(value) || 0) * 100) / 100;

const clampPercent = (value: number): number =>
  Math.min(Math.max(Number(value) || 0, 0), 100);

/* Detail DTO → refund line. Amounts fall back to a local calculation whenever
   the backend leaves them at zero. */
const toLine = (
  detail: ProductReturnDetail,
  index: number,
): PendingChallanLine => {
  const qty = Number(detail.qty) || 0;
  const unitPrice = Number(detail.unitPrice) || 0;
  const discountPercent = clampPercent(detail.discountPercent);
  const vatPercent = Number(detail.vatPercent) || 0;

  const unitPriceAfterDiscount =
    Number(detail.unitPriceAfterDiscount) > 0
      ? r2(Number(detail.unitPriceAfterDiscount))
      : r2(unitPrice * (1 - discountPercent / 100));

  const unitVatAfterDiscount =
    Number(detail.unitVATAfterDiscount) > 0
      ? r2(Number(detail.unitVATAfterDiscount))
      : r2((unitPriceAfterDiscount * vatPercent) / 100);

  return {
    id: Number(detail.detailId) || index + 1,
    barcode: detail.barcode ?? "",
    invoiceNo: detail.invoiceNo ?? "",
    productName: "",
    qty,
    unitPrice,
    unitPriceAfterDiscount,
    discountPercent,
    vatPercent,
    unitVatAfterDiscount,
  };
};

/* Product names are not part of the return detail, so each barcode is resolved
   once through the barcode lookup; a failed lookup just leaves the name blank. */
const resolveProductNames = async (
  barcodes: string[],
): Promise<Record<string, string>> => {
  const unique = Array.from(new Set(barcodes.filter(Boolean)));

  const entries = await Promise.all(
    unique.map(async (code) => {
      try {
        const product = await getProductByBarcode(code);
        return [
          code,
          product?.prodName || product?.productDescription || "",
        ] as const;
      } catch {
        return [code, ""] as const;
      }
    }),
  );

  return Object.fromEntries(entries) as Record<string, string>;
};

// ======================================================
// PENDING CHALLAN MODAL
// ======================================================

export default function PendingChallanModal({
  open,
  onClose,
  onApply,
}: PendingChallanModalProps) {
  const [challans, setChallans] = useState<ApprovedProductReturn[]>([]);
  const [isListLoading, setIsListLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [loadingReturnId, setLoadingReturnId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState("");

  // ====================================================
  // CHALLANS — GET /api/ProductReturns/approved
  // ====================================================

  useEffect(() => {
    let cancelled = false;

    getApprovedProductReturns()
      .then((rows) => {
        if (cancelled) return;
        setChallans(rows);
        setListError("");
      })
      .catch((err) => {
        console.error("Approved product returns error:", err);
        if (cancelled) return;
        setChallans([]);
        setListError("Unable to load pending challans.");
      })
      .finally(() => {
        if (!cancelled) setIsListLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ====================================================
  // HANDLERS
  // ====================================================

  /* Pressing a challan loads its products, hands them to the refund page and
     closes the list. */
  const handleLoad = async (row: ApprovedProductReturn) => {
    if (loadingReturnId !== null) return;

    setLoadError("");
    setLoadingReturnId(row.returnId);

    try {
      const details = await getProductReturnDetails(row.returnId);
      const master = details.master ?? row;
      const mapped = (details.details ?? []).map(toLine);

      const names = await resolveProductNames(
        mapped.map((line) => line.barcode),
      );

      onApply({
        returnId: master.returnId,
        returnRequestNo: master.returnRequestNo,
        customerContactNumber: master.customerContactNumber ?? "",
        lines: mapped.map((line) => ({
          ...line,
          productName: names[line.barcode] ?? "",
        })),
      });

      onClose();
    } catch (err) {
      console.error("Load challan details error:", err);
      setLoadError("Unable to load this challan's products.");
    } finally {
      setLoadingReturnId(null);
    }
  };

  // ====================================================
  // RENDER
  // ====================================================

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#DDE5DF] bg-white shadow-2xl"
        style={{ animation: "rf-pop 180ms ease-out" }}
      >
        {/* HEADER */}

        <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-gradient-to-r from-[#10673E] to-[#0D5A35] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <FileText size={20} className="text-white" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">
                Pending Challan
              </h2>
              <p className="mt-0.5 text-xs text-white/70">
                Pick a challan to load it into the refund
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/80 transition-all hover:bg-white/20 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* LIST */}

        {loadError && (
          <div className="flex shrink-0 items-center gap-2 border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-600">
            <AlertTriangle size={16} />
            {loadError}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isListLoading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#746969]">
              <Loader2 size={16} className="animate-spin" />
              Loading challans...
            </div>
          ) : listError ? (
            <p className="px-6 py-14 text-center text-sm text-[#B84A4A]">
              {listError}
            </p>
          ) : challans.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-[#9AA29C]">
              No pending challans found
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#F1F8F3]">
                <tr className="border-b border-[#E6EAE3] text-[11px] uppercase tracking-wide text-[#6a8d78]">
                  <th className="px-4 py-2.5 font-semibold">Challan</th>
                  <th className="px-4 py-2.5 font-semibold">Phone</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#ccd1c9]">
                {challans.map((row) => (
                  <tr
                    key={row.returnId}
                    onClick={() =>
                      loadingReturnId === null && handleLoad(row)
                    }
                    className={`transition-colors hover:bg-[#F7FBF8] ${
                      loadingReturnId !== null
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer"
                    }`}
                  >
                    <td className="px-4 py-2.5 font-semibold text-[#17231D]">
                      <span className="inline-flex items-center gap-1.5">
                        {loadingReturnId === row.returnId && (
                          <Loader2
                            size={12}
                            className="animate-spin text-[#10673E]"
                          />
                        )}
                        {row.returnRequestNo}
                      </span>
                    </td>

                    <td className="px-4 py-2.5 tabular-nums text-[#5a5252]">
                      {row.customerContactNumber || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* FOOTER */}

        <div className="flex shrink-0 items-center justify-end border-t border-[#E6EAE3] bg-white px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#DDE5DF] bg-white px-4 text-xs font-medium text-[#10673E] transition hover:border-[#0E9351] hover:bg-[#F1F8F3] active:scale-[0.98]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
