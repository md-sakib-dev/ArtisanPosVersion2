import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
  type ValueFormatterParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2, RefreshCw, RotateCcw, X } from "lucide-react";

import {
  getFactoryReturnReport,
  type FactoryReturnReportRow,
} from "../../api/factoryReturnApi";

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
      {type === "success" ? <RotateCcw size={18} /> : <X size={18} />}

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

const formatDate = (value: string): string => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString(undefined, {
      month: "numeric",
    day: "numeric",
    year: "numeric",
  });
};

const textOrDash = (value: string | null | undefined): string =>
  value && value.trim() ? value : "—";

const qtyFormatter = (params: ValueFormatterParams<FactoryReturnReportRow>) => {
  if (params.value == null) return "0";

  return Number(params.value).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const FactoryReturnReport = () => {
  const [rows, setRows] = useState<FactoryReturnReportRow[]>([]);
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
      const response = await getFactoryReturnReport();

      if (!response.success) {
        setToast({
          message: response.message || "Failed to load the factory return report",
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
            : "Failed to load the factory return report",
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

  const totalQty = useMemo(
    () => rows.reduce((total, row) => total + Number(row.returnQuantity), 0),
    [rows]
  );

  const totalReturns = useMemo(
    () => new Set(rows.map((row) => row.factoryReturnNo)).size,
    [rows]
  );

  /* ---------------------------------------------------------------- */
  /* Grid Columns                                                      */
  /* ---------------------------------------------------------------- */

  const columnDefs = useMemo<ColDef<FactoryReturnReportRow>[]>(
    () => [
      {
        field: "returnDate",
        headerName: "Return Date",
        minWidth: 150,
        flex: 0.9,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => formatDate(params.value),
      },
      {
        field: "factoryReturnNo",
        headerName: "Return No",
        minWidth: 180,
        flex: 1.1,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "returnFor",
        headerName: "Return For",
        minWidth: 110,
        flex: 0.6,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "barcode",
        headerName: "Barcode",
        minWidth: 120,
        flex: 0.7,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productName",
        headerName: "Product Name",
        minWidth: 190,
        flex: 1.3,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productDescription",
        headerName: "Description",
        minWidth: 260,
        flex: 1.7,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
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
        field: "style",
        headerName: "Style",
        minWidth: 100,
        flex: 0.6,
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
        field: "returnQuantity",
        headerName: "Qty",
        minWidth: 100,
        flex: 0.6,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: qtyFormatter,
      },
      {
        field: "remarks",
        headerName: "Remarks",
        minWidth: 200,
        flex: 1.3,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<FactoryReturnReportRow>>(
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
      sheetName: "Factory Return",
      fileName: `Factory-Return-Report-${new Date().toISOString().slice(0, 10)}`,

      headers: [
        "Return Date",
        "Return No",
        "Return For",
        "Barcode",
        "Product Name",
        "Description",
        "Group",
        "Type",
        "Style",
        "Category",
        "Brand",
        "Size",
        "Color",
        "Qty",
        "Remarks",
      ],

      rows: rows.map((row) => [
        formatDate(row.returnDate),
        row.factoryReturnNo,
        row.returnFor,
        row.barcode,
        row.productName,
        row.productDescription,
        row.group,
        row.type,
        row.style,
        row.category,
        row.brand,
        row.size,
        row.color,
        row.returnQuantity,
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
              <RotateCcw size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937] md:text-2xl">
                Factory Return Report
              </h1>

              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                Products returned to the factory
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
              <RotateCcw size={16} className="text-[#10673E]" />

              <h2 className="text-[14px] font-bold text-[#1F2937]">
                Factory Return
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
                  Loading factory returns...
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                <RotateCcw size={28} className="text-[#10673E]/40" />

                <p className="mt-3 text-[13px] font-medium">
                  No factory returns found
                </p>

                <p className="mt-1 text-[12px]">
                  Press Refresh to reload the returns.
                </p>
              </div>
            ) : (
              <AgGridProvider modules={[AllCommunityModule]}>
                <AgGridReact<FactoryReturnReportRow>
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
                    Returns
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {totalReturns.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Total Qty
                  </span>

                  <span className="rounded-lg bg-[#10673E] px-4 py-1.5 text-[14px] font-bold text-white">
                    {totalQty.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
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

export default FactoryReturnReport;
