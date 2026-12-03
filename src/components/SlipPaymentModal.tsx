import { useCallback, useEffect, useState } from "react";
import { FileText, Loader2, RefreshCw, ShoppingCart, X } from "lucide-react";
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
interface SlipLine {
  requestId: number;
  referenceNo: string;
  redeemTypeName: string;
  contactNo: string;
  amount: number;
}

interface SlipPaymentModalProps {
  open: boolean;
  onClose: () => void;
  onSlipEntriesChange: (entries: ChannelPaymentEntry[]) => void;
  /** Slip types from GET /api/TransactionChannels, loaded by the sale screen. */
  channelOptions?: DropdownOption[];
}

// ======================================================
// HELPERS
// ======================================================

const money = (value: number): string =>
  (Number(value) || 0).toLocaleString("en-IN");

/* The approved list can carry every redeem type, so only the slip ones
   belong on this modal. */
const isSlipRequest = (request: ApprovedRedeemRequest): boolean => {
  const type = `${request.redeemType} ${request.redeemTypeName}`.toLowerCase();

  return type.includes("slip") || type.includes("credit");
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
// SLIP PAYMENT MODAL
// ======================================================

export default function SlipPaymentModal({
  open,
  onClose,
  onSlipEntriesChange,
}: SlipPaymentModalProps) {
  /* Right pane — approved slip requests waiting to be paid. */
  const [requests, setRequests] = useState<ApprovedRedeemRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  /* Left pane — the request whose detail was loaded. */
  const [loadedRequest, setLoadedRequest] = useState<SlipLine | null>(null);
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
      const slips = rows.filter(isSlipRequest);

      /* A backend that names its types differently must not empty the list. */
      setRequests(slips.length > 0 ? slips : rows);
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

  /* Clicking a pending request loads its detail into the cart. */
  const handleLoadRequest = async (request: ApprovedRedeemRequest) => {
    setError("");
    setIsDetailLoading(true);

    try {
      const detail = await getRedeemRequestDetail(request.requestId);
      const source = detail ?? request;

      setLoadedRequest({
        requestId: source.requestId || request.requestId,
        referenceNo: source.referenceNo || request.referenceNo,
        redeemTypeName:
          source.redeemTypeName ||
          source.redeemType ||
          request.redeemTypeName ||
          request.redeemType,
        contactNo: source.contactNo || request.contactNo,
        amount: Number(source.amount) || 0,
      });
    } catch (err) {
      console.error("Redeem request detail error:", err);
      setLoadedRequest(null);
      setError(
        classifyApiError(err)?.message ??
          "Unable to load the request detail.",
      );
    } finally {
      setIsDetailLoading(false);
    }
  };

  /* Cancel → drop the loaded request and the amount it put on the sale. */
  const handleCancel = () => {
    setLoadedRequest(null);
    setError("");
    onSlipEntriesChange([]);
  };

  /* Save Payment → the amount is added to the sale. */
  const handleSave = () => {
    if (!loadedRequest) {
      setError("Load a pending request before saving.");
      return;
    }

    onSlipEntriesChange([
      {
        amount: loadedRequest.amount,
        channelOptionId: 0,
        refNo: loadedRequest.referenceNo,
      },
    ]);
    onClose();
  };

  // ====================================================
  // RENDER
  // ====================================================

  if (!open) {
    return null;
  }

  const totalAmount = loadedRequest ? loadedRequest.amount : 0;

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
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Slip Payment</h2>
              <p className="mt-0.5 text-xs text-white/70">
                Pick a pending request and load its credit slip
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
                Slip Items
                {loadedRequest && (
                  <span className="rounded-full bg-[#E8F5ED] px-2 py-0.5 text-xs font-semibold text-[#10673E]">
                    1
                  </span>
                )}
              </h3>

              <div className="flex items-center gap-3">
                {loadedRequest && (
                  <span className="text-xs font-medium text-[#8A938B]">
                    Req #{loadedRequest.requestId}
                    {loadedRequest.contactNo
                      ? ` · ${loadedRequest.contactNo}`
                      : ""}
                  </span>
                )}

                {loadedRequest && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5D3D3] bg-white px-3 text-xs font-semibold text-[#B84A4A] transition-all hover:border-[#B84A4A] hover:bg-[#FBEEEE] active:scale-[0.98]"
                  >
                    <X size={13} />
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              {isDetailLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-[#9AA29C]">
                  <Loader2 size={26} className="animate-spin" />
                  <p className="mt-3 text-sm font-medium">Loading request…</p>
                </div>
              ) : !loadedRequest ? (
                <div className="flex flex-col items-center justify-center py-12 text-[#9AA29C]">
                  <FileText size={30} strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-medium">No slip loaded</p>
                  <p className="mt-1 text-xs">
                    Select a pending request on the right to load its credit
                    slip
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EAE3] bg-[#F1F8F3] text-[11px] uppercase tracking-wide text-[#66736B]">
                      <th className="px-3 py-3 font-semibold">
                        Credit Slip No
                      </th>
                      <th className="px-3 py-3 font-semibold">Slip Type</th>
                      <th className="px-3 py-3 font-semibold">Contact No</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Amount
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#ECEFEA]">
                    <tr className="transition-colors hover:bg-[#F7FBF8]">
                      <td className="px-3 py-3 font-mono text-xs tracking-wider text-[#17231D]">
                        {loadedRequest.referenceNo || "-"}
                      </td>

                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5ED] px-2.5 py-1 text-xs font-semibold text-[#10673E]">
                          {loadedRequest.redeemTypeName || "Credit Slip"}
                        </span>
                      </td>

                      <td className="px-3 py-3 tabular-nums text-xs text-[#66736B]">
                        {loadedRequest.contactNo || "-"}
                      </td>

                      <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#10673E]">
                        ৳{money(loadedRequest.amount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>

            {loadedRequest && (
              <div className="flex shrink-0 items-center justify-end gap-4 border-t border-[#E6EAE3] px-4 py-2 text-xs text-[#8A938B]">
                <span>1 slip</span>
              </div>
            )}
          </div>

          {/* ---------------- RIGHT: pending requests ---------------- */}

          <div className="col-span-4 flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#E6EAE3] bg-white shadow-sm">
            <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-[#F1F8F3] px-4 py-3">
              <h3 className="text-sm font-semibold text-[#66736B]">
                Pending Requests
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
                      <th className="px-3 py-2 font-semibold">Contact No</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#ccd1c9]">
                    {requests.map((request) => {
                      const isLoaded =
                        loadedRequest?.requestId === request.requestId;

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
              label="Total Slips"
              value={loadedRequest ? "1" : "0"}
            />

            <SummaryField
              label="Total Slip Amount"
              value={`৳${money(totalAmount)}`}
              highlight
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={!loadedRequest}
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0E9351] px-8 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#10673E] hover:shadow-md active:scale-[0.98] ${
              !loadedRequest ? "cursor-not-allowed opacity-50" : ""
            }`}
          >
            <FileText size={16} />
            Save Payment
          </button>
        </div>
      </div>
    </div>
  );
}
