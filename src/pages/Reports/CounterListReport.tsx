import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getCounterListReport,
  type CounterListReportRow,
} from "../../api/counterApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

const CounterListReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const [rows, setRows] = useState<CounterListReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  // GET /api/reports/counter-list
  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const response = await getCounterListReport();

        if (cancelled) return;

        setRows(response.data);
        setError(
          response.success ? "" : response.message || "Failed to load counters",
        );
      } catch (err) {
        console.error("Counter list report error:", err);
        if (cancelled) return;

        setRows([]);
        setError(
          err instanceof Error ? err.message : "Failed to load counters",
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

  const columnDefs = useMemo<ColDef<CounterListReportRow>[]>(
    () => [
      {
        field: "counterCode",
        headerName: "Counter Code",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "counterName",
        headerName: "Counter Name",
        minWidth: 160,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "branchName",
        headerName: "Branch",
        minWidth: 160,
        flex: 1,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "ipAddress",
        headerName: "IP Address",
        minWidth: 150,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "macAddress",
        headerName: "MAC Address",
        minWidth: 190,
        filter: "agTextColumnFilter",
        floatingFilter: true,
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

  const defaultColDef = useMemo<ColDef<CounterListReportRow>>(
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
        <h1 className="text-2xl font-semibold text-[#354536]">Counter List</h1>

        <p className="mt-1 text-sm text-gray-500">
          Search, filter and sort counter information
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Counter List
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading counters..." : `${rows.length} counters`}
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
                  sheetName: "Counters",
                  fileName: `Counter-List-${new Date().toISOString().slice(0, 10)}`,
                  headers: [
                    "Counter ID",
                    "Counter Code",
                    "Counter Name",
                    "Branch",
                    "IP Address",
                    "MAC Address",
                    "Status",
                  ],
                  rows: rows.map((c) => [
                    c.counterId,
                    c.counterCode,
                    c.counterName,
                    c.branchName,
                    c.ipAddress,
                    c.macAddress,
                    c.currentStatus,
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
                Loading counters...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<CounterListReportRow>
                className="counter-list-report-grid"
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

export default CounterListReport;
