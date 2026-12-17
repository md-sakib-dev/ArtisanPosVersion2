import { useEffect, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getCustomerListReport,
  type CustomerListReportRow,
} from "../../api/customerApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

const CustomerListReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const [rows, setRows] = useState<CustomerListReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  // GET /api/reports/customer-list
  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const response = await getCustomerListReport();

        if (cancelled) return;

        setRows(response.data);
        setError(
          response.success ? "" : response.message || "Failed to load customers",
        );
      } catch (err) {
        console.error("Customer list report error:", err);
        if (cancelled) return;

        setRows([]);
        setError(
          err instanceof Error ? err.message : "Failed to load customers",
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

  const columnDefs = useMemo<ColDef<CustomerListReportRow>[]>(
    () => [
      {
        field: "customerName",
        headerName: "Customer Name",
        minWidth: 200,
        flex: 1.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "mobileNumber",
        headerName: "Mobile Number",
        minWidth: 150,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "emailAddress",
        headerName: "Email",
        minWidth: 200,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "presentAddress",
        headerName: "Present Address",
        minWidth: 240,
        flex: 2,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        wrapText: true,
        autoHeight: true,
      },
      {
        field: "gender",
        headerName: "Gender",
        minWidth: 110,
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

  const defaultColDef = useMemo<ColDef<CustomerListReportRow>>(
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
        <h1 className="text-2xl font-semibold text-[#354536]">Customer List</h1>

        <p className="mt-1 text-sm text-gray-500">
          Search, filter and sort customer information
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Customer List
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading customers..." : `${rows.length} customers`}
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
                  sheetName: "Customers",
                  fileName: `Customer-List-${new Date().toISOString().slice(0, 10)}`,
                  headers: [
                    "Customer ID",
                    "Customer Name",
                    "Mobile Number",
                    "Email",
                    "Present Address",
                    "Gender",
                    "Status",
                  ],
                  rows: rows.map((c) => [
                    c.customerId,
                    c.customerName,
                    c.mobileNumber,
                    c.emailAddress,
                    c.presentAddress,
                    c.gender,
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
                Loading customers...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<CustomerListReportRow>
                className="customer-list-report-grid"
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

export default CustomerListReport;
