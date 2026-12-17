import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getDiscountListReport,
  type DiscountListReportRow,
} from "../../api/discountApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

/** "2026-10-31T18:00:00.000Z" -> "2026-10-31" */
const formatDate = (value: string): string =>
  value ? value.slice(0, 10) : "";

const DiscountListReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const [rows, setRows] = useState<DiscountListReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  // GET /api/reports/discount-list
  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const response = await getDiscountListReport();

        if (cancelled) return;

        setRows(response.data);
        setError(
          response.success
            ? ""
            : response.message || "Failed to load the discount list",
        );
      } catch (err) {
        console.error("Discount list report error:", err);
        if (cancelled) return;

        setRows([]);
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load the discount list",
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  const columnDefs = useMemo<ColDef<DiscountListReportRow>[]>(
    () => [
      {
        field: "discountCode",
        headerName: "Discount Code",
        minWidth: 140,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "discountName",
        headerName: "Discount Name",
        minWidth: 200,
        flex: 1.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "discountType",
        headerName: "Type",
        minWidth: 120,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "discountValue",
        headerName: "Value",
        minWidth: 100,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        type: "numericColumn",
        valueFormatter: (params) =>
          params.value != null ? Number(params.value).toLocaleString() : "",
      },
      {
        field: "maximumDiscountAmount",
        headerName: "Max Discount",
        minWidth: 140,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        type: "numericColumn",
        valueFormatter: (params) =>
          params.value != null ? Number(params.value).toLocaleString() : "",
      },
      {
        field: "minimumSaleAmount",
        headerName: "Min Sale Amount",
        minWidth: 150,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        type: "numericColumn",
        valueFormatter: (params) =>
          params.value != null ? Number(params.value).toLocaleString() : "",
      },
      {
        field: "startDate",
        headerName: "Start Date",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => formatDate(params.value ?? ""),
      },
      {
        field: "endDate",
        headerName: "End Date",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => formatDate(params.value ?? ""),
      },
      {
        field: "currentStatus",
        headerName: "Status",
        minWidth: 120,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<DiscountListReportRow>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
    }),
    []
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F5F2EA] p-4 text-sm">
      {/* Report Header */}
      <div className="mb-4 shrink-0">
        <h1 className="text-2xl font-semibold text-[#354536]">
          Discount List
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Search, filter and sort discount information
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Discount List
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading discounts..." : `${rows.length} discounts`}
            </p>

            {error && <p className="mt-1 text-sm text-[#B84A4A]">{error}</p>}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLoadKey((key) => key + 1)}
              disabled={isLoading}
              className="h-9 rounded-md bg-[#10673E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D5A34] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Loading..." : "Load"}
            </button>

            {!isLoading && rows.length > 0 && (
              <ExportButton
              onClick={() =>
                exportToExcel({
                  sheetName: "Discounts",
                  fileName: `Discount-List-${new Date().toISOString().slice(0, 10)}`,
                  headers: [
                    "Discount ID",
                    "Discount Code",
                    "Discount Name",
                    "Type",
                    "Value",
                    "Max Discount",
                    "Min Sale Amount",
                    "Start Date",
                    "End Date",
                    "Status",
                  ],
                  rows: rows.map((d) => [
                    d.discountId,
                    d.discountCode,
                    d.discountName,
                    d.discountType,
                    d.discountValue,
                    d.maximumDiscountAmount,
                    d.minimumSaleAmount,
                    formatDate(d.startDate),
                    formatDate(d.endDate),
                    d.currentStatus,
                  ]),
                })
              }
                loading={isExporting}
              />
            )}
          </div>
        </div>

        {/* AG Grid */}
        <div className="min-h-0 flex-1">
          {isLoading ? (
            <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
              <Loader2 size={28} className="animate-spin text-[#10673E]/60" />

              <p className="mt-3 text-[13px] font-medium">
                Loading discounts...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<DiscountListReportRow>
                className="discount-list-report-grid"
                theme={themeBalham}
                rowData={rows}
                columnDefs={columnDefs}
                defaultColDef={defaultColDef}
                animateRows={true}
                pagination={true}
                paginationPageSize={20}
                paginationPageSizeSelector={[10, 20, 50, 100]}
              />
            </AgGridProvider>
          )}
        </div>
      </div>
    </div>
  );
};

export default DiscountListReport;
