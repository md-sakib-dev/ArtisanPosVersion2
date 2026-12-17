import { useCallback, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getRedeemRequestReport,
  type RedeemRequestReportRow,
} from "../../api/redeemRequestReportApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const toInputDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const money = (value: number): string =>
  value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** "2026-12-31T00:00:00+06:00" -> "2026-12-31" */
const dateOnly = (value: string): string => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  });
};

/** "2026-12-01T08:59:26.511" -> "08:59:26" */


/** "2026-12-01T15:48:58.672+06:00" -> "2026-12-01 15:48:58" */
const dateTimeOnly = (value: string): string => {
  if (!value) return "";

  const date = dateOnly(value);
  const time = value.includes("T") ? value.slice(11, 19) : "";

  return time ? `${date} ${time}` : date;
};

const userOrDash = (value: number | null): string =>
  value === null ? "—" : String(value);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const RedeemRequestReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [startDate, setStartDate] = useState(toInputDate(firstOfMonth));
  const [endDate, setEndDate] = useState(toInputDate(today));

  const [rows, setRows] = useState<RedeemRequestReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");

  // GET /api/reports/redeem-request?startDate=&endDate=
  const load = useCallback(async (from: string, to: string) => {
    setIsLoading(true);
    setError("");

    try {
      const response = await getRedeemRequestReport(from, to);

      setRows(response.data);
      setHasLoaded(true);
      setError(
        response.success ? "" : response.message || "Failed to load redeem requests"
      );
    } catch (err) {
      console.error("Redeem request report error:", err);
      setRows([]);
      setHasLoaded(true);
      setError(
        err instanceof Error ? err.message : "Failed to load redeem requests"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const columnDefs = useMemo<ColDef<RedeemRequestReportRow>[]>(
    () => [
      {
        field: "referenceNo",
        headerName: "Reference No",
        minWidth: 160,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "redeemType",
        headerName: "Redeem Type",
        minWidth: 150,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "contactNo",
        headerName: "Contact No",
        minWidth: 140,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "amount",
        headerName: "Amount",
        minWidth: 120,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "expiryDate",
        headerName: "Expiry Date",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateOnly(params.value ?? ""),
      },
      {
        field: "createdAt",
        headerName: "Created",
        minWidth: 175,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateTimeOnly(params.value ?? ""),
      },
      {
        field: "createdBy",
        headerName: "Created By",
        minWidth: 120,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => userOrDash(params.value ?? null),
      },
      {
        field: "checkedBy",
        headerName: "Checked By",
        minWidth: 120,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => userOrDash(params.value ?? null),
      },
      {
        field: "checkedAt",
        headerName: "Checked",
        minWidth: 175,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateTimeOnly(params.value ?? ""),
      },
      {
        field: "verifiedAt",
        headerName: "Verified",
        minWidth: 175,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateTimeOnly(params.value ?? ""),
      },
      {
        field: "redeemedAt",
        headerName: "Redeemed",
        minWidth: 175,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateTimeOnly(params.value ?? ""),
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<RedeemRequestReportRow>>(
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
          Redeem Request Report
        </h1>

        <p className="mt-1 text-sm text-gray-500">Redeem requests by date</p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Redeem Requests
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading
                ? "Loading redeem requests..."
                : hasLoaded
                  ? `${rows.length} redeem requests`
                  : "Set a date range, then select Apply"}
            </p>

            {error && <p className="mt-1 text-sm text-[#B84A4A]">{error}</p>}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Start Date
              </span>
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-sm text-[#1F2937] focus:border-[#10673E] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                End Date
              </span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-sm text-[#1F2937] focus:border-[#10673E] focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => load(startDate, endDate)}
              disabled={isLoading || !startDate || !endDate}
              className="h-9 rounded-md bg-[#10673E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D5A34] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Loading..." : "Apply"}
            </button>

            {!isLoading && rows.length > 0 && (
              <ExportButton
                onClick={() =>
                  exportToExcel({
                    sheetName: "Redeem Requests",
                    fileName: `Redeem-Request-Report-${startDate}-to-${endDate}`,
                    headers: [
                      "Reference No",
                      "Redeem Type",
                      "Contact No",
                      "Amount",
                      "Expiry Date",
                      "Created At",
                      "Created By",
                      "Checked By",
                      "Checked At",
                      "Verified At",
                      "Redeemed At",
                    ],
                    rows: rows.map((r) => [
                      r.referenceNo,
                      r.redeemType,
                      r.contactNo,
                      r.amount,
                      dateOnly(r.expiryDate),
                      dateTimeOnly(r.createdAt),
                      r.createdBy,
                      r.checkedBy,
                      dateTimeOnly(r.checkedAt),
                      dateTimeOnly(r.verifiedAt),
                      dateTimeOnly(r.redeemedAt),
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
                Loading redeem requests...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<RedeemRequestReportRow>
                className="redeem-request-report-grid"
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

export default RedeemRequestReport;
