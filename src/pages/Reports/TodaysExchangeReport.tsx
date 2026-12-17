import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, X } from "lucide-react";

import { getTodaysExchangeReport } from "../../api/regularSaleApi";

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

function Toast({
  message,
  type,
  onClose,
}: {
  message: string;
  type: "success" | "error";
  onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className={`fixed top-5 right-5 z-[60] flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all duration-300 ${
        type === "success"
          ? "border-[#10673E]/20 bg-white text-[#10673E]"
          : "border-red-200 bg-white text-red-600"
      }`}
      style={{ animation: "fade-up 0.3s ease both" }}
    >
      {type === "success" ? <RefreshCw size={18} /> : <X size={18} />}

      <span className="text-sm font-medium">{message}</span>

      <button
        onClick={onClose}
        className="ml-2 text-[#94A3B8] hover:text-[#64748B]"
      >
        <X size={14} />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const formatMoney = (value: number): string =>
  Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const TodaysExchangeReport = () => {
  const [exchangeAmount, setExchangeAmount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  /* ---------------------------------------------------------------- */
  /* Load Report                                                      */
  /* ---------------------------------------------------------------- */

  const loadReport = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getTodaysExchangeReport();

      if (!response.success) {
        setToast({
          message: response.message || "Failed to load today's exchange",
          type: "error",
        });

        setExchangeAmount(0);
        setLoaded(false);
        return;
      }

      setExchangeAmount(response.exchangeAmount);
      setLoaded(true);
    } catch (error) {
      setToast({
        message:
          error instanceof Error
            ? error.message
            : "Failed to load today's exchange",
        type: "error",
      });

      setExchangeAmount(0);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ---------------------------------------------------------------- */
  /* UI                                                                */
  /* ---------------------------------------------------------------- */

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F5F7F3]">
      <div
        className="flex min-h-0 flex-1 flex-col gap-5 p-4 lg:p-6"
        style={{ animation: "fade-up 0.4s ease both" }}
      >
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}

        {/* ---------------------------------------------------------- */}
        {/* Header                                                     */}
        {/* ---------------------------------------------------------- */}

        <header className="shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10673E]/10 text-[#10673E]">
              <RefreshCw size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937] md:text-2xl">
                Today's Exchange Report
              </h1>

              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                Exchange amount recorded today
              </p>
            </div>
          </div>
        </header>

        {/* ---------------------------------------------------------- */}
        {/* Report Card                                                */}
        {/* ---------------------------------------------------------- */}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
          {/* Card Header */}

          <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFBFC] px-5 py-3">
            <div className="flex items-center gap-2 pb-1">
              <RefreshCw size={16} className="text-[#10673E]" />

              <h2 className="text-[14px] font-bold text-[#1F2937]">
                Today's Exchange
              </h2>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                onClick={() => void loadReport()}
                disabled={loading}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-[#10673E] px-3.5 text-[12.5px] font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0D5A35] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm"
              >
                {loading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <RefreshCw size={14} />
                )}
                Load
              </button>
            </div>
          </div>

          {/* Amount */}

          <div className="flex min-h-0 flex-1 items-center justify-center p-6">
            {loading ? (
              <div className="flex flex-col items-center text-[#94A3B8]">
                <Loader2
                  size={28}
                  className="animate-spin text-[#10673E]/60"
                />

                <p className="mt-3 text-[13px] font-medium">
                  Loading today's exchange...
                </p>
              </div>
            ) : (
              <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-[#F8FAF9] px-8 py-10 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Exchange Amount
                </p>

                <p className="mt-3 text-3xl font-bold tracking-tight text-[#10673E] md:text-4xl">
                  {formatMoney(exchangeAmount)}
                </p>

                <p className="mt-3 text-[12px] text-[#94A3B8]">
                  {loaded
                    ? "Total exchanged today"
                    : "No exchange has been recorded today yet"}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TodaysExchangeReport;
