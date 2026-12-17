import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Tag, Loader2, X } from "lucide-react";
import {
  getProductTypeReport,
  type ProductType,
} from "../../api/productTypeApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

/* ------------------------------------------------------------------ */
/* Toast                                                                */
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
      {type === "success" ? <Tag size={18} /> : <X size={18} />}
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
/* Page                                                                 */
/* ------------------------------------------------------------------ */

const ProductTypeReport = () => {
  const [types, setTypes] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const { exportToExcel, isExporting } = useExcelExport();
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        const response = await getProductTypeReport();

        if (cancelled) return;

        if (!response.success) {
          setToast({
            message: response.message || "Failed to load product types",
            type: "error",
          });
          setTypes([]);
        } else {
          setTypes(response.data);
        }
      } catch (error) {
        if (cancelled) return;
        setToast({
          message:
            error instanceof Error
              ? error.message
              : "Failed to load product types",
          type: "error",
        });
        setTypes([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  const sortedTypes = useMemo(
    () => [...types].sort((a, b) => a.productTypeId - b.productTypeId),
    [types]
  );

  const columnDefs = useMemo<ColDef<ProductType>[]>(
    () => [
      {
        field: "typeName",
        headerName: "Type Name",
        minWidth: 250,
        flex: 1,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "groupName",
        headerName: "Group Name",
        minWidth: 250,
        flex: 1,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => params.value ?? "—",
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<ProductType>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
    }),
    []
  );

  return (
    /* Full-height flex column — the grid gets a definite height via
       flex-1, otherwise it collapses to the pagination bar only */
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

        {/* -------- Header -------- */}
        <header className="shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10673E]/10 text-[#10673E]">
              <Tag size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937] md:text-2xl">
                Product Type Report
              </h1>
              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                View all product types
              </p>
            </div>
          </div>
        </header>

        {/* -------- Report Card -------- */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
          {/* Card Header Bar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFBFC] px-5 py-3">
            <div className="flex items-center gap-2">
              <Tag size={16} className="text-[#10673E]" />
              <h2 className="text-[14px] font-bold text-[#1F2937]">
                Product Types
              </h2>
              {!loading && (
                <span className="rounded-md bg-[#10673E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#10673E]">
                  {sortedTypes.length} records
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLoadKey((key) => key + 1)}
                disabled={loading}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-[#10673E] px-3.5 text-[12.5px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0D5A35] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Loading..." : "Load"}
              </button>

            {!loading && sortedTypes.length > 0 && (
              <ExportButton
                onClick={() =>
                  exportToExcel({
                    sheetName: "Product Types",
                    fileName: `Product-Type-Report-${new Date().toISOString().slice(0, 10)}`,
                    headers: ["Type Name", "Group Name"],
                    rows: sortedTypes.map((t) => [t.typeName, t.groupName]),
                  })
                }
                loading={isExporting}
                />
              )}
            </div>
          </div>

          {/* Grid — flex-1 gives the grid its full available height */}
          <div className="min-h-0 flex-1 p-4">
            {loading ? (
              <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                <Loader2
                  size={28}
                  className="animate-spin text-[#10673E]/60"
                />
                <p className="mt-3 text-[13px] font-medium">
                  Loading product types...
                </p>
              </div>
            ) : (
              <AgGridProvider modules={[AllCommunityModule]}>
                <AgGridReact<ProductType>
                  className="h-full w-full"
                  theme={themeBalham}
                  rowData={sortedTypes}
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
        </div>
      </div>
    </div>
  );
};

export default ProductTypeReport;
