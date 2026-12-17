import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, ShoppingCart, Ticket, Trash2, X } from "lucide-react";
import type { DropdownOption } from "../api/transactionChannelApi";
import type { ChannelPaymentEntry } from "../types/payment";
import {
  getApprovedRedeemRequests,
  getRedeemRequestDetail,
  type ApprovedRedeemRequest,
} from "../api/redeemRequestApi";
import { classifyApiError } from "../api/apiError";

// ======================================================
// TYPES
// ======================================================

/** The request loaded into the cart from GET /api/RedeemRequests/{id}. */
interface VoucherLine {
  requestId: number;
  referenceNo: string;
  redeemTypeName: string;
  contactNo: string;
  amount: number;
}

interface VoucherPaymentModalProps {
  open: boolean;
  onClose: () => void;
  onVoucherEntriesChange: (entries: ChannelPaymentEntry[]) => void;
  /** Voucher types from GET /api/TransactionChannels, loaded by the sale screen. */
  channelOptions?: DropdownOption[];
}

// ======================================================
// HELPERS
// ======================================================

const money = (value: number): string =>
  (Number(value) || 0).toLocaleString("en-IN");

/* The approved list can carry every redeem type, so only the voucher ones
   belong on this modal. */
const isVoucherRequest = (request: ApprovedRedeemRequest): boolean => {
  const type = `${request.redeemType} ${request.redeemTypeName}`.toLowerCase();

  return type.includes("voucher") || type.includes("gift");
};

/* Read-only amount field shown beside the Save button. */
function SummaryField({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="min-w-[140px] flex-1 basis-40">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#8A938B]">
        {label}
      </span>

      <div
        className={`flex h-11 items-center justify-end rounded-lg border px-3 tabular-nums ${
          highlight
            ? "border-[#B7E2C7] bg-[#E8F5ED] text-base font-bold text-[#10673E]"
            : "border-[#E6EAE3] bg-[#FAFBF9] text-sm font-semibold text-[#17231D]"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

// ======================================================
// VOUCHER PAYMENT MODAL
// ======================================================

export default function VoucherPaymentModal({
  open,
  onClose,
  onVoucherEntriesChange,
}: VoucherPaymentModalProps) {
  /* Right pane — approved voucher requests waiting to be paid. */
  const [requests, setRequests] = useState<ApprovedRedeemRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  /* Left pane — the vouchers added to the sale, in the order they were picked. */
  const [entries, setEntries] = useState<VoucherLine[]>([]);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [error, setError] = useState("");

  // ====================================================
  // APPROVED REQUEST LIST
  // ====================================================

  const loadApprovedRequests = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const rows = await getApprovedRedeemRequests();
      const vouchers = rows.filter(isVoucherRequest);

      /* A backend that names its types differently must not empty the list. */
      setRequests(vouchers.length > 0 ? vouchers : rows);
    } catch (err) {
      console.error("Approved redeem requests error:", err);
      setRequests([]);
      setLoadError(
        classifyApiError(err)?.message ??
          "Unable to load the pending requests.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  /* Refreshed every time the modal is opened. The fetch is deferred so the
     modal can paint its loading state first. */
  useEffect(() => {
    if (!open) {
      return;
    }

    const timerId = window.setTimeout(() => {
      void loadApprovedRequests();
    }, 0);

    return () => window.clearTimeout(timerId);
  }, [open, loadApprovedRequests]);

  // ====================================================
  // HANDLERS
  // ====================================================

  /* Parent needs the amount of each voucher, plus its type and request id —
     the type tells whether the invoice discount is allowed, the request id
     is posted as the payment's referenceId. */
  const toSummaries = (list: VoucherLine[]): ChannelPaymentEntry[] =>
    list.map((entry) => ({
      amount: entry.amount,
      channelOptionId: 0,
      refNo: entry.referenceNo,
      requestId: entry.requestId,
      redeemTypeName: entry.redeemTypeName,
    }));

  /* Clicking a pending request appends its detail to the cart. */
  const handleLoadRequest = async (request: ApprovedRedeemRequest) => {
    setError("");
    setIsDetailLoading(true);

    try {
      const detail = await getRedeemRequestDetail(request.requestId);
      const source = detail ?? request;

      const line: VoucherLine = {
        requestId: source.requestId || request.requestId,
        referenceNo: source.referenceNo || request.referenceNo,
        redeemTypeName:
          source.redeemTypeName ||
          source.redeemType ||
          request.redeemTypeName ||
          request.redeemType,
        contactNo: source.contactNo || request.contactNo,
        amount: Number(source.amount) || 0,
      };

      /* The same request picked twice would be paid twice. */
      if (entries.some((entry) => entry.requestId === line.requestId)) {
        setError("This voucher is already added to the sale.");
        return;
      }

      setEntries([...entries, line]);
    } catch (err) {
      console.error("Redeem request detail error:", err);
      setError(
        classifyApiError(err)?.message ??
          "Unable to load the request detail.",
      );
    } finally {
      setIsDetailLoading(false);
    }
  };

  /* Removing one row keeps the sale in step with what is still in the cart. */
  const handleRemoveEntry = (requestId: number) => {
    const remaining = entries.filter((entry) => entry.requestId !== requestId);

    setError("");
    setEntries(remaining);
    onVoucherEntriesChange(toSummaries(remaining));
  };

  /* Cancel → drop every loaded voucher and the amount it put on the sale. */
  const handleCancel = () => {
    setEntries([]);
    setError("");
    onVoucherEntriesChange([]);
  };

  /* Save Payment → every voucher in the cart is added to the sale. */
  const handleSave = () => {
    if (entries.length === 0) {
      setError("Add at least one voucher before saving.");
      return;
    }

    onVoucherEntriesChange(toSummaries(entries));
    onClose();
  };

  // ====================================================
  // RENDER
  // ====================================================

  if (!open) {
    return null;
  }

  const totalAmount = entries.reduce((sum, entry) => sum + entry.amount, 0);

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
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#DDE5DF] bg-white shadow-2xl"
        style={{ animation: "fade-up 0.3s ease both" }}
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-gradient-to-r from-[#10673E] to-[#0D5A35] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Ticket size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Voucher Payment</h2>
              <p className="mt-0.5 text-xs text-white/70">
                Pick a pending request and load its voucher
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

        {/* ================================================= */}
        {/* BODY — cart | pending requests */}
        {/* ================================================= */}

        <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 bg-[#FAFBF9] p-6">
          {error && (
            <div className="col-span-12 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* ---------------- LEFT: cart ---------------- */}

          <div className="col-span-8 flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#E6EAE3] bg-white shadow-sm">
            <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-[#F1F8F3] px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#66736B]">
                <ShoppingCart size={14} className="text-[#10673E]" />
                Voucher Items
                {entries.length > 0 && (
                  <span className="rounded-full bg-[#E8F5ED] px-2 py-0.5 text-xs font-semibold text-[#10673E]">
                    {entries.length}
                  </span>
                )}
              </h3>

              <div className="flex items-center gap-3">
                {entries.length > 0 && (
                  <span className="text-xs font-medium text-[#8A938B]">
                    {entries.length} selected
                  </span>
                )}

                {entries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5D3D3] bg-white px-3 text-xs font-semibold text-[#B84A4A] transition-all hover:border-[#B84A4A] hover:bg-[#FBEEEE] active:scale-[0.98]"
                  >
                    <Trash2 size={13} />
                    Clear All
                  </button>
                )}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              {isDetailLoading && entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-[#9AA29C]">
                  <Loader2 size={26} className="animate-spin" />
                  <p className="mt-3 text-sm font-medium">Loading request…</p>
                </div>
              ) : entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-[#9AA29C]">
                  <Ticket size={30} strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-medium">No vouchers added</p>
                  <p className="mt-1 text-xs">
                    Pick a pending request on the right to add its voucher
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EAE3] bg-[#F1F8F3] text-[11px] uppercase tracking-wide text-[#66736B]">
                      <th className="px-3 py-3 font-semibold">Reference No</th>
                      <th className="px-3 py-3 font-semibold">Voucher Type</th>
                      <th className="px-3 py-3 font-semibold">Contact No</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Amount
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#ECEFEA]">
                    {entries.map((entry) => (
                      <tr
                        key={entry.requestId}
                        className="transition-colors hover:bg-[#F7FBF8]"
                      >
                        <td className="px-3 py-3 font-mono text-xs tracking-wider text-[#17231D]">
                          {entry.referenceNo || "-"}
                        </td>

                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5ED] px-2.5 py-1 text-xs font-semibold text-[#10673E]">
                            {entry.redeemTypeName || "Voucher"}
                          </span>
                        </td>

                        <td className="px-3 py-3 tabular-nums text-xs text-[#66736B]">
                          {entry.contactNo || "-"}
                        </td>

                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#10673E]">
                          ৳{money(entry.amount)}
                        </td>

                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveEntry(entry.requestId)}
                            title="Remove this voucher"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#B84A4A] transition-all hover:bg-[#FCECEC]"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {entries.length > 0 && (
              <div className="flex shrink-0 items-center justify-end gap-4 border-t border-[#E6EAE3] px-4 py-2 text-xs text-[#8A938B]">
                <span>
                  {entries.length} voucher{entries.length === 1 ? "" : "s"}
                </span>
              </div>
            )}
          </div>

          {/* ---------------- RIGHT: pending requests ---------------- */}

          <div className="col-span-4 flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#E6EAE3] bg-white shadow-sm">
            <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-[#F1F8F3] px-4 py-3">
              <h3 className="text-sm font-semibold text-[#66736B]">
                Pending Redeem Lists
              </h3>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#E8F5ED] px-2 py-0.5 text-xs font-semibold text-[#10673E]">
                  {requests.length}
                </span>

                <button
                  type="button"
                  onClick={() => void loadApprovedRequests()}
                  disabled={isLoading}
                  className="rounded-md p-1 text-[#66736B] transition-colors hover:bg-white hover:text-[#10673E] disabled:cursor-not-allowed disabled:opacity-50"
                  title="Refresh"
                >
                  <RefreshCw
                    size={13}
                    className={isLoading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-10 text-[#9AA29C]">
                  <Loader2 size={22} className="animate-spin" />
                  <p className="mt-2 text-xs">Loading pending requests…</p>
                </div>
              ) : loadError ? (
                <p className="px-4 py-10 text-center text-sm text-red-600">
                  {loadError}
                </p>
              ) : requests.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-[#9AA29C]">
                  No pending requests found
                </p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EAE3] text-[11px] uppercase tracking-wide text-[#6a8d78]">
                      <th className="px-3 py-2 font-semibold">
                        Reference No
                      </th>
                      <th className="px-3 py-2 font-semibold">Voucher Type</th>
                      <th className="px-3 py-2 font-semibold">Contact No</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#ccd1c9]">
                    {requests.map((request) => {
                      const isLoaded = entries.some(
                        (entry) => entry.requestId === request.requestId,
                      );

                      return (
                        <tr
                          key={request.requestId}
                          onClick={() => void handleLoadRequest(request)}
                          className={`cursor-pointer ${
                            isLoaded
                              ? "bg-[#bfd6c6]"
                              : "transition-colors hover:bg-[#F7FBF8]"
                          }`}
                        >
                          <td className="px-3 py-2">
                            <div className="font-mono text-xs font-semibold tracking-wider text-[#17231D]">
                              {request.referenceNo || "-"}
                            </div>
                            <div className="text-[11px] text-[#8A938B]">
                              #{request.requestId}
                            </div>
                          </td>

                          <td className="px-3 py-2 whitespace-nowrap text-xs font-semibold text-[#10673E]">
                            {request.redeemTypeName ||
                              request.redeemType ||
                              "Voucher"}
                          </td>

                          <td className="px-3 py-2 text-right tabular-nums text-xs text-[#66736B]">
                            {request.contactNo || "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* ================================================= */}
        {/* FOOTER — totals sit on the same line as Save */}
        {/* ================================================= */}

        <div className="flex shrink-0 flex-wrap items-end justify-between gap-4 border-t border-[#E6EAE3] bg-white px-6 py-4">
          <div className="flex flex-1 flex-wrap items-end gap-3">
            <SummaryField
              label="Total Vouchers"
              value={String(entries.length)}
            />

            <SummaryField
              label="Total Voucher Amount"
              value={`৳${money(totalAmount)}`}
              highlight
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={entries.length === 0}
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0E9351] px-8 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#10673E] hover:shadow-md active:scale-[0.98] ${
              entries.length === 0 ? "cursor-not-allowed opacity-50" : ""
            }`}
          >
            <Ticket size={16} />
            Save Payment
          </button>
        </div>
      </div>
    </div>
  );
}
