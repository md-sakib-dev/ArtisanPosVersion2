import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getApplicationUserReport,
  type ApplicationUserReportRow,
} from "../../api/userApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

/** "2026-09-09T14:12:59.918+06:00" -> "2026-09-09" */
const formatDate = (value: string): string => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  });
};

const ApplicationUserReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const [rows, setRows] = useState<ApplicationUserReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  // GET /api/reports/application-user
  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const response = await getApplicationUserReport();

        if (cancelled) return;

        setRows(response.data);
        setError(
          response.success
            ? ""
            : response.message || "Failed to load application users",
        );
      } catch (err) {
        console.error("Application user report error:", err);
        if (cancelled) return;

        setRows([]);
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load application users",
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

  const columnDefs = useMemo<ColDef<ApplicationUserReportRow>[]>(
    () => [
      {
        field: "loginId",
        headerName: "Login ID",
        minWidth: 160,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "employeeName",
        headerName: "Employee Name",
        minWidth: 200,
        flex: 1.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "employeeId",
        headerName: "Employee ID",
        minWidth: 140,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "roleName",
        headerName: "Role",
        minWidth: 160,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "branchName",
        headerName: "Branch",
        minWidth: 160,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "createdAt",
        headerName: "Created Date",
        minWidth: 140,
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

  const defaultColDef = useMemo<ColDef<ApplicationUserReportRow>>(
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
          Application User Report
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Search, filter and sort application user information
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Application Users
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading users..." : `${rows.length} users`}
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
                  sheetName: "Application Users",
                  fileName: `Application-User-Report-${new Date().toISOString().slice(0, 10)}`,
                  headers: [
                    "User ID",
                    "Login ID",
                    "Employee Name",
                    "Employee ID",
                    "Role",
                    "Branch",
                    "Created Date",
                    "Status",
                  ],
                  rows: rows.map((u) => [
                    u.userId,
                    u.loginId,
                    u.employeeName,
                    u.employeeId,
                    u.roleName,
                    u.branchName,
                    formatDate(u.createdAt),
                    u.currentStatus,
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

              <p className="mt-3 text-[13px] font-medium">Loading users...</p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<ApplicationUserReportRow>
                className="application-user-report-grid"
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

export default ApplicationUserReport;
