import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, Loader2, Ticket, X } from "lucide-react";
import {
  getAvailableVouchers,
  type AvailableVoucher,
} from "../api/voucherSaleApi";

// ======================================================
// HELPERS
// ======================================================

const money = (value: number): string =>
  (Number(value) || 0).toLocaleString("en-IN");

// ======================================================
// TYPES
// ======================================================

interface VoucherSearchModalProps {
  onClose: () => void;
  onSelect: (voucher: AvailableVoucher) => void;
}

// ======================================================
// MODAL
// ======================================================

export default function VoucherSearchModal({
  onClose,
  onSelect,
}: VoucherSearchModalProps) {
  const [vouchers, setVouchers] = useState<AvailableVoucher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // ====================================================
  // LOAD — GET /api/vouchersales/available-for-sale
  // ====================================================

  useEffect(() => {
    let cancelled = false;

    getAvailableVouchers()
      .then((res) => {
        if (cancelled) return;

        setVouchers(res.data);

        if (!res.success) {
          setError(res.message || "Unable to load available vouchers.");
        }
      })
      .catch((err) => {
        if (cancelled) return;

        console.error("Available vouchers error:", err);
        setVouchers([]);
        setError(
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || "Unable to load available vouchers.",
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ====================================================
  // RENDER
  // ====================================================

  /* Portalled to <body> so the page's animated wrapper cannot trap the
     overlay inside its column. */
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DDE5DF] bg-white shadow-2xl"
        style={{ animation: "fade-up 0.3s ease both" }}
      >
        {/* HEADER */}

        <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-gradient-to-r from-[#10673E] to-[#0D5A35] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Ticket size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Available Vouchers
              </h2>
              <p className="mt-0.5 text-xs text-white/70">
                Pick a voucher to fill the serial number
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

        {/* BODY */}

        <div className="flex min-h-0 flex-1 flex-col gap-4 bg-[#FAFBF9] p-6">
          {error && (
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#E6EAE3] bg-white shadow-sm">
            <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-[#F1F8F3] px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#66736B]">
                <Ticket size={14} className="text-[#10673E]" />
                Vouchers For Sale
                {!isLoading && !error && (
                  <span className="rounded-full bg-[#E8F5ED] px-2 py-0.5 text-xs font-semibold text-[#10673E]">
                    {vouchers.length}
                  </span>
                )}
              </h3>

              <span className="text-xs font-medium text-[#8A938B]">
                Select fills the voucher serial
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#746969]">
                  <Loader2 size={16} className="animate-spin" />
                  Loading available vouchers...
                </div>
              ) : vouchers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-[#9AA29C]">
                  <Ticket size={30} strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-medium">
                    No vouchers available
                  </p>
                  <p className="mt-1 text-xs">
                    Every voucher is either sold or redeemed.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EAE3] bg-[#F1F8F3] text-[11px] uppercase tracking-wide text-[#66736B]">
                      <th className="px-3 py-3 font-semibold">Voucher Serial</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Amount
                      </th>
                      <th className="px-3 py-3 text-center font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#ECEFEA]">
                    {vouchers.map((voucher, idx) => (
                      <tr
                        key={`${voucher.voucherInDetailId}-${voucher.voucherSerial}-${idx}`}
                        className="transition-colors hover:bg-[#F7FBF8]"
                      >
                        <td className="px-3 py-3 font-mono text-xs tracking-wider text-[#17231D]">
                          {voucher.voucherSerial || "-"}
                        </td>

                        <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums text-[#10673E]">
                          ৳{money(voucher.voucherAmount)}
                        </td>

                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => onSelect(voucher)}
                            className="inline-flex h-7 items-center justify-center gap-1 rounded-md bg-[#0E9351] px-3 text-xs font-semibold text-white transition-all hover:bg-[#10673E] active:scale-[0.98]"
                          >
                            <Check size={13} />
                            Select
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex shrink-0 items-center justify-between border-t border-[#E6EAE3] bg-white px-6 py-4">
          <p className="text-xs text-[#8A938B]">
            {vouchers.length > 0
              ? `${vouchers.length} voucher${
                  vouchers.length === 1 ? "" : "s"
                } available`
              : "No vouchers to show"}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#DDE5DF] bg-white px-6 text-sm font-semibold text-[#10673E] transition hover:border-[#0E9351] hover:bg-[#F1F8F3] active:scale-[0.98]"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
