import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getBranchListReport,
  type BranchListReportRow,
} from "../../api/branchApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

const BranchListReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const [rows, setRows] = useState<BranchListReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  // GET /api/reports/branch-list
  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const response = await getBranchListReport();

        if (cancelled) return;

        setRows(response.data);
        setError(
          response.success ? "" : response.message || "Failed to load branches",
        );
      } catch (err) {
        console.error("Branch list report error:", err);
        if (cancelled) return;

        setRows([]);
        setError(
          err instanceof Error ? err.message : "Failed to load branches",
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

  const columnDefs = useMemo<ColDef<BranchListReportRow>[]>(
    () => [
      {
        field: "branchName",
        headerName: "Branch Name",
        minWidth: 200,
        flex: 1.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "branchAddress",
        headerName: "Address",
        minWidth: 260,
        flex: 2,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        wrapText: true,
        autoHeight: true,
      },
      {
        field: "branchContact",
        headerName: "Contact",
        minWidth: 140,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "vatRegNo",
        headerName: "VAT Reg No",
        minWidth: 150,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "branchStatus",
        headerName: "Status",
        minWidth: 120,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<BranchListReportRow>>(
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
        <h1 className="text-2xl font-semibold text-[#354536]">Branch List</h1>

        <p className="mt-1 text-sm text-gray-500">
          Search, filter and sort branch information
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Branch List
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading branches..." : `${rows.length} branches`}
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
                  sheetName: "Branches",
                  fileName: `Branch-List-${new Date().toISOString().slice(0, 10)}`,
                  headers: [
                    "Branch ID",
                    "Branch Name",
                    "Address",
                    "Contact",
                    "VAT Reg No",
                    "Status",
                  ],
                  rows: rows.map((b) => [
                    b.branchId,
                    b.branchName,
                    b.branchAddress,
                    b.branchContact,
                    b.vatRegNo,
                    b.branchStatus,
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
                Loading branches...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<BranchListReportRow>
                className="branch-list-report-grid"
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

export default BranchListReport;
