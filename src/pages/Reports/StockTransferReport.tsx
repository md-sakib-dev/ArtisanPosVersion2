import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
  type ValueFormatterParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { ArrowLeftRight, Loader2, Search, X } from "lucide-react";

import {
  getStockTransferReport,
  type StockTransferReportRow,
} from "../../api/stockTransferApi";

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
      {type === "success" ? <ArrowLeftRight size={18} /> : <X size={18} />}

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

interface ReportRow extends StockTransferReportRow {
  amount: number;
}

const isoDate = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const formatDateTime = (value: string): string => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString(undefined, {
    // day: "2-digit",
    // month: "short",
    // year: "numeric",
    // hour: "2-digit",
    // minute: "2-digit",
     month: "numeric",
    day: "numeric",
    year: "numeric",
  });
};

const textOrDash = (value: string | null | undefined): string =>
  value && value.trim() ? value : "—";

const numberFormatter = (params: ValueFormatterParams<ReportRow>) => {
  if (params.value == null) return "0";

  return Number(params.value).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const moneyFormatter = (params: ValueFormatterParams<ReportRow>) => {
  if (params.value == null) return "0.00";

  return Number(params.value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const StockTransferReport = () => {
  const today = useMemo(() => new Date(), []);

  const [startDate, setStartDate] = useState(
    isoDate(new Date(today.getFullYear(), today.getMonth(), 1))
  );

  const [endDate, setEndDate] = useState(isoDate(today));

  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(false);

  const { exportToExcel, isExporting } = useExcelExport();

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  /* ---------------------------------------------------------------- */
  /* Load Report                                                      */
  /* ---------------------------------------------------------------- */

  const loadReport = useCallback(
    async (start: string, end: string) => {
      if (!start || !end) {
        setToast({
          message: "Select both a start and an end date",
          type: "error",
        });
        return;
      }

      if (start > end) {
        setToast({
          message: "The start date cannot be after the end date",
          type: "error",
        });
        return;
      }

      setLoading(true);

      try {
        const response = await getStockTransferReport({
          startDate: start,
          endDate: end,
        });

        if (!response.success) {
          setToast({
            message:
              response.message || "Failed to load the stock transfer report",
            type: "error",
          });

          setRows([]);
          return;
        }

        setRows(
          response.data.map((row) => ({
            ...row,
            amount: Number(row.price) * Number(row.transferQty),
          }))
        );
      } catch (error) {
        setToast({
          message:
            error instanceof Error
              ? error.message
              : "Failed to load the stock transfer report",
          type: "error",
        });

        setRows([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /* ---------------------------------------------------------------- */
  /* Totals                                                           */
  /* ---------------------------------------------------------------- */

  const totalQty = useMemo(
    () => rows.reduce((total, row) => total + Number(row.transferQty), 0),
    [rows]
  );

  const totalAmount = useMemo(
    () => rows.reduce((total, row) => total + Number(row.amount), 0),
    [rows]
  );

  const totalTransfers = useMemo(
    () => new Set(rows.map((row) => row.stockTransferNo)).size,
    [rows]
  );

  /* ---------------------------------------------------------------- */
  /* Grid Columns                                                      */
  /* ---------------------------------------------------------------- */

  const columnDefs = useMemo<ColDef<ReportRow>[]>(
    () => [
      {
        field: "transferTime",
        headerName: "Transfer Date",
        minWidth: 175,
        flex: 1,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => formatDateTime(params.value),
      },
      {
        field: "stockTransferNo",
        headerName: "Transfer No",
        minWidth: 140,
        flex: 0.9,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "transferTo",
        headerName: "Transfer To",
        minWidth: 130,
        flex: 0.8,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "barcode",
        headerName: "Barcode",
        minWidth: 130,
        flex: 0.8,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productName",
        headerName: "Product Name",
        minWidth: 200,
        flex: 1.4,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "group",
        headerName: "Group",
        minWidth: 110,
        flex: 0.7,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "type",
        headerName: "Type",
        minWidth: 110,
        flex: 0.7,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "category",
        headerName: "Category",
        minWidth: 110,
        flex: 0.7,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "style",
        headerName: "Style",
        minWidth: 100,
        flex: 0.6,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "brand",
        headerName: "Brand",
        minWidth: 110,
        flex: 0.7,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "size",
        headerName: "Size",
        minWidth: 90,
        flex: 0.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "color",
        headerName: "Color",
        minWidth: 90,
        flex: 0.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "price",
        headerName: "Price",
        minWidth: 110,
        flex: 0.7,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
      {
        field: "transferQty",
        headerName: "Qty",
        minWidth: 100,
        flex: 0.6,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: numberFormatter,
      },
      {
        field: "amount",
        headerName: "Amount",
        minWidth: 130,
        flex: 0.8,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
      {
        field: "remarks",
        headerName: "Remarks",
        minWidth: 160,
        flex: 1,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<ReportRow>>(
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
      sheetName: "Stock Transfer",
      fileName: `Stock-Transfer-Report-${startDate}_${endDate}`,

      headers: [
        "Transfer Date",
        "Transfer No",
        "Transfer To",
        "Barcode",
        "Product Name",
        "Group",
        "Type",
        "Category",
        "Style",
        "Brand",
        "Size",
        "Color",
        "Price",
        "Qty",
        "Amount",
        "Remarks",
      ],

      rows: rows.map((row) => [
        formatDateTime(row.transferTime),
        row.stockTransferNo,
        row.transferTo,
        row.barcode,
        row.productName,
        row.group,
        row.type,
        row.category,
        row.style,
        row.brand,
        row.size,
        row.color,
        row.price,
        row.transferQty,
        row.amount,
        row.remarks,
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
              <ArrowLeftRight size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937] md:text-2xl">
                Stock Transfer Report
              </h1>

              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                Stock transfers between two dates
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
              <ArrowLeftRight size={16} className="text-[#10673E]" />

              <h2 className="text-[14px] font-bold text-[#1F2937]">
                Stock Transfer
              </h2>

              {!loading && (
                <span className="rounded-md bg-[#10673E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#10673E]">
                  {rows.length} records
                </span>
              )}
            </div>

            {/* Date range + actions */}

            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                  Start Date
                </span>

                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="h-8 rounded-lg border border-[#DDE5DF] bg-white px-2.5 text-[12.5px] text-[#17231D] outline-none transition focus:border-[#0E9351] focus:ring-2 focus:ring-[#0E9351]/15"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                  End Date
                </span>

                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="h-8 rounded-lg border border-[#DDE5DF] bg-white px-2.5 text-[12.5px] text-[#17231D] outline-none transition focus:border-[#0E9351] focus:ring-2 focus:ring-[#0E9351]/15"
                />
              </label>

              <button
                type="button"
                onClick={() => void loadReport(startDate, endDate)}
                disabled={loading}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-[#10673E] px-3.5 text-[12.5px] font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0D5A35] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm"
              >
                {loading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Search size={14} />
                )}
                Search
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
                  Loading stock transfers...
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                <ArrowLeftRight size={28} className="text-[#10673E]/40" />

                <p className="mt-3 text-[13px] font-medium">
                  No stock transfers found for the selected date range
                </p>

                <p className="mt-1 text-[12px]">
                  Pick a different range and press Search.
                </p>
              </div>
            ) : (
              <AgGridProvider modules={[AllCommunityModule]}>
                <AgGridReact<ReportRow>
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
                    Transfers
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {totalTransfers.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Total Qty
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {totalQty.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Total Amount
                  </span>

                  <span className="rounded-lg bg-[#10673E] px-4 py-1.5 text-[14px] font-bold text-white">
                    {totalAmount.toLocaleString(undefined, {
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

export default StockTransferReport;
