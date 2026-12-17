import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
  type ValueFormatterParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Boxes, Loader2, RefreshCw, X } from "lucide-react";

import {
  getStockValuationReport,
  type StockValuationReportRow,
} from "../../api/stockReportApi";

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
      {type === "success" ? <Boxes size={18} /> : <X size={18} />}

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

const textOrDash = (value: string | null | undefined): string =>
  value && value.trim() ? value : "—";

const numberFormatter = (
  params: ValueFormatterParams<StockValuationReportRow>
) => {
  if (params.value == null) return "0";

  return Number(params.value).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const moneyFormatter = (
  params: ValueFormatterParams<StockValuationReportRow>
) => {
  if (params.value == null) return "0.00";

  return Number(params.value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const StockValuaion = () => {
  const [rows, setRows] = useState<StockValuationReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const { exportToExcel, isExporting } = useExcelExport();

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  /* ---------------------------------------------------------------- */
  /* Load Stock Valuation                                             */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (reloadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        const response = await getStockValuationReport();

        if (cancelled) return;

        if (!response.success) {
          setToast({
            message: response.message || "Failed to load stock valuation",
            type: "error",
          });

          setRows([]);
        } else {
          setRows(response.data);
        }
      } catch (error) {
        if (cancelled) return;

        setToast({
          message:
            error instanceof Error
              ? error.message
              : "Failed to load stock valuation",
          type: "error",
        });

        setRows([]);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  /* ---------------------------------------------------------------- */
  /* Totals                                                            */
  /* ---------------------------------------------------------------- */

  const totalQuantity = useMemo(
    () => rows.reduce((total, row) => total + Number(row.productQuantity), 0),
    [rows]
  );

  const totalPrice = useMemo(
    () => rows.reduce((total, row) => total + Number(row.totalPrice), 0),
    [rows]
  );

  /* ---------------------------------------------------------------- */
  /* Grid Columns                                                      */
  /* ---------------------------------------------------------------- */

  const columnDefs = useMemo<ColDef<StockValuationReportRow>[]>(
    () => [
      {
        field: "productName",
        headerName: "Product Name",
        minWidth: 180,
        flex: 1,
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
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "productDescription",
        headerName: "Description",
        minWidth: 350,
        flex: 2,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "group",
        headerName: "Group",
        minWidth: 130,
        flex: 0.8,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "type",
        headerName: "Type",
        minWidth: 130,
        flex: 0.8,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "category",
        headerName: "Category",
        minWidth: 150,
        flex: 0.9,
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
        minWidth: 130,
        flex: 0.8,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "size",
        headerName: "Size",
        minWidth: 100,
        flex: 0.6,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "color",
        headerName: "Color",
        minWidth: 100,
        flex: 0.6,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => textOrDash(params.value),
      },
      {
        field: "vatPercent",
        headerName: "VAT %",
        minWidth: 100,
        flex: 0.6,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
      {
        field: "productQuantity",
        headerName: "Quantity",
        minWidth: 120,
        flex: 0.7,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: numberFormatter,
      },
      {
        field: "productPrice",
        headerName: "Product Price",
        minWidth: 130,
        flex: 0.8,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
      {
        field: "totalPrice",
        headerName: "Total Price",
        minWidth: 150,
        flex: 0.9,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: moneyFormatter,
      },
    ],
    []
  );

  /* ---------------------------------------------------------------- */
  /* Default Column Definition                                        */
  /* ---------------------------------------------------------------- */

  const defaultColDef = useMemo<ColDef<StockValuationReportRow>>(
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
      sheetName: "Stock Valuation",
      fileName: `Stock-Valuation-${new Date().toISOString().slice(0, 10)}`,

      headers: [
        "Product Name",
        "Barcode",
        "Description",
        "Group",
        "Type",
        "Category",
        "Style",
        "Brand",
        "Size",
        "Color",
        "VAT %",
        "Quantity",
        "Product Price",
        "Total Price",
      ],

      rows: rows.map((row) => [
        row.productName,
        row.barcode,
        row.productDescription,
        row.group,
        row.type,
        row.category,
        row.style,
        row.brand,
        row.size,
        row.color,
        row.vatPercent,
        row.productQuantity,
        row.productPrice,
        row.totalPrice,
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
              <Boxes size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937] md:text-2xl">
                Stock Valuation
              </h1>

              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                View detailed stock valuation
              </p>
            </div>
          </div>
        </header>

        {/* ---------------------------------------------------------- */}
        {/* Report Card                                                */}
        {/* ---------------------------------------------------------- */}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs">

          {/* Card Header */}

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFBFC] px-5 py-3">
            <div className="flex items-center gap-2">
              <Boxes size={16} className="text-[#10673E]" />

              <h2 className="text-[14px] font-bold text-[#1F2937]">
                Stock Valuation
              </h2>

              {!loading && (
                <span className="rounded-md bg-[#10673E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#10673E]">
                  {rows.length} records
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                disabled={loading}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-[#DDE5DF] bg-[#10673E] px-3 text-[12.5px] font-semibold text-white shadow-sm transition-all duration-200  hover:border-[#0E9351]/40  disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : undefined} 
                />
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
                  Loading stock valuation...
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                <Boxes size={28} className="text-[#10673E]/40" />

                <p className="mt-3 text-[13px] font-medium">
                  No stock valuation found
                </p>
              </div>
            ) : (
              <AgGridProvider modules={[AllCommunityModule]}>
                <AgGridReact<StockValuationReportRow>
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
                    Total Qty
                  </span>

                  <span className="rounded-lg bg-[#10673E]/10 px-3 py-1.5 text-[14px] font-bold text-[#10673E]">
                    {totalQuantity.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Total Price
                  </span>

                  <span className="rounded-lg bg-[#10673E] px-4 py-1.5 text-[14px] font-bold text-white">
                    {totalPrice.toLocaleString(undefined, {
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

export default StockValuaion;
