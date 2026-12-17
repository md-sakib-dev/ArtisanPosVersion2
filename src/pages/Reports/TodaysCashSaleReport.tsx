import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
  type ValueFormatterParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Banknote, Loader2, RefreshCw, X } from "lucide-react";

import {
  getTodaysCashSaleReport,
  type TodaysCashSaleReportRow,
} from "../../api/regularSaleApi";

import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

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
      {type === "success" ? <Banknote size={18} /> : <X size={18} />}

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

const moneyFormatter = (params: ValueFormatterParams<TodaysCashSaleReportRow>) => {
  if (params.value == null) return "0.00";

  return Number(params.value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const TodaysCashSaleReport = () => {
  const [rows, setRows] = useState<TodaysCashSaleReportRow[]>([]);
  const [loading, setLoading] = useState(false);

  const { exportToExcel, isExporting } = useExcelExport();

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
      const response = await getTodaysCashSaleReport();

      if (!response.success) {
        setToast({
          message: response.message || "Failed to load today's cash sales",
          type: "error",
        });

        setRows([]);
        return;
      }

      setRows(response.data);
    } catch (error) {
      setToast({
        message:
          error instanceof Error
            ? error.message
            : "Failed to load today's cash sales",
        type: "error",
      });

      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ---------------------------------------------------------------- */
  /* Totals                                                           */
  /* ---------------------------------------------------------------- */

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, row) => ({
          received: acc.received + Number(row.cashReceived),
          refund: acc.refund + Number(row.cashRefund),
        }),
        { received: 0, refund: 0 }
      ),
    [rows]
  );

  const netCash = totals.received - totals.refund;

  /* ---------------------------------------------------------------- */
  /* Grid Columns                                                      */
  /* ---------------------------------------------------------------- */

  const columnDefs = useMemo<ColDef<TodaysCashSaleReportRow>[]>(
    () => [
      {
        field: "invoiceNo",
        headerName: "Invoice No",
        minWidth: 200,
        flex: 1.2,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "cashReceived",
        headerName: "Cash Received",
        minWidth: 160,
        flex: 1,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
      {
        field: "cashRefund",
        headerName: "Cash Refund",
        minWidth: 160,
        flex: 1,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<TodaysCashSaleReportRow>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
    }),
    []
  );

  /* ---------------------------------------------------------------- */
  /* Export                                                            */
  /* ---------------------------------------------------------------- */

  const handleExport = () => {
    exportToExcel({
      sheetName: "Cash Sales",
      fileName: `Cash-Sales-Report-${new Date().toISOString().slice(0, 10)}`,

      headers: ["Invoice No", "Cash Received", "Cash Refund"],

      rows: rows.map((row) => [
        row.invoiceNo,
        row.cashReceived,
        row.cashRefund,
      ]),
    });
  };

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
              <Banknote size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937] md:text-2xl">
                Cash Sales Report
              </h1>

              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                Cash received and refunded per invoice today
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
              <Banknote size={16} className="text-[#10673E]" />

              <h2 className="text-[14px] font-bold text-[#1F2937]">
                Cash Sales
              </h2>

              {!loading && (
                <span className="rounded-md bg-[#10673E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#10673E]">
                  {rows.length} records
                </span>
              )}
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

              {!loading && rows.length > 0 && (
                <ExportButton onClick={handleExport} loading={isExporting} />
              )}
            </div>
          </div>

          {/* -------------------------------------------------------- */}
          {/* Grid                                                      */}
          {/* -------------------------------------------------------- */}

          <div className="min-h-0 flex-1 p-4">
            {loading ? (
              <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                <Loader2
                  size={28}
                  className="animate-spin text-[#10673E]/60"
                />

                <p className="mt-3 text-[13px] font-medium">
                  Loading cash sales...
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                <Banknote size={28} className="text-[#10673E]/40" />

                <p className="mt-3 text-[13px] font-medium">
                  No cash sales recorded today
                </p>

                <p className="mt-1 text-[12px]">
                  Press Refresh to reload the sales.
                </p>
              </div>
            ) : (
              <AgGridProvider modules={[AllCommunityModule]}>
                <AgGridReact<TodaysCashSaleReportRow>
                  className="h-full w-full"
                  theme={themeBalham}
                  rowData={rows}
                  columnDefs={columnDefs}
                  defaultColDef={defaultColDef}
                  animateRows={true}
                  pagination={true}
                  paginationPageSize={10}
                  paginationPageSizeSelector={[10, 20, 50, 100]}
                />
              </AgGridProvider>
            )}
          </div>

          {/* -------------------------------------------------------- */}
          {/* Total Footer                                              */}
          {/* -------------------------------------------------------- */}

          {!loading && rows.length > 0 && (
            <div className="shrink-0 border-t border-[#E5E7EB] bg-[#F8FAF9] px-5 py-4">
              <div className="flex flex-wrap items-center justify-end gap-8">
                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Invoices
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {rows.length.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Total Received
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {totals.received.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Total Refund
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {totals.refund.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Net Cash
                  </span>

                  <span className="rounded-lg bg-[#10673E] px-4 py-1.5 text-[14px] font-bold text-white">
                    {netCash.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TodaysCashSaleReport;
