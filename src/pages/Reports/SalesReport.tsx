import { useCallback, useMemo, useState } from "react";
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
  type ICellRendererParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import {
  getSalesReport,
  type SalesReportInvoice,
} from "../../api/salesReportApi";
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

/** "2026-12-01T00:00:00" -> "2026-12-01" */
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
const timeOnly = (value: string): string => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

/** Stable row key — invoice numbers are unique per invoice. */
const invoiceKey = (invoice: SalesReportInvoice | undefined): string =>
  invoice?.invoiceNo ?? "";

/**
 * Grid row: an invoice line, or its expanded detail line (`__detail`).
 * The detail line is a real data row so the grid gives it a definite
 * height when it is rendered as a full-width row.
 */
interface SalesGridRow extends SalesReportInvoice {
  __detail?: boolean;
}

/* ------------------------------------------------------------------ */
/* Expanded-row detail (full-width row renderer)                       */
/* ------------------------------------------------------------------ */

function InvoiceDetail(params: ICellRendererParams<SalesGridRow>) {
  const invoice = params.data;

  if (!invoice) return null;

  return (
    <div className="h-full overflow-auto bg-[#FCFCFA] px-4 py-3">
      {/* Product lines */}
      {invoice.products.length === 0 ? (
        <p className="text-[12.5px] text-[#94A3B8]">
          No product lines on this invoice.
        </p>
      ) : (
        <table className="w-full border-collapse bg-white text-[12.5px]">
          <thead className="bg-[#F8FAF7]">
            <tr className="border-b border-[#E5E7EB] text-left text-[11px] uppercase tracking-wide text-gray-500">
              <th className="px-3 py-2">Product</th>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2">Barcode</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">Unit ex-VAT</th>
              <th className="px-3 py-2 text-right">Total ex-VAT</th>
              <th className="px-3 py-2 text-right">After Disc.</th>
              <th className="px-3 py-2 text-right">Discount</th>
              <th className="px-3 py-2 text-right">VAT</th>
              <th className="px-3 py-2 text-right">VAT %</th>
            </tr>
          </thead>
          <tbody>
            {invoice.products.map((p, i) => (
              <tr
                key={`${p.barcode}-${i}`}
                className="border-b border-[#F1F5F9] last:border-b-0"
              >
                <td className="px-3 py-1.5 font-medium text-[#1F2937]">
                  {p.productName}
                </td>
                <td className="px-3 py-1.5 text-[#6B7280]">
                  {p.productDescription}
                </td>
                <td className="px-3 py-1.5 text-[#6B7280]">{p.barcode}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {p.quantity}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.unitPrice)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.totalPrice)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.unitPriceExVat)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.totalPriceExVat)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.afterDiscount)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.discountAmount)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.vatAmount)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {p.vatPercent}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const SalesReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [startDate, setStartDate] = useState(toInputDate(firstOfMonth));
  const [endDate, setEndDate] = useState(toInputDate(today));

  const [rows, setRows] = useState<SalesReportInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // GET /api/reports/sales-report?startDate=&endDate=
  const load = useCallback(async (from: string, to: string) => {
    setIsLoading(true);
    setError("");

    try {
      const response = await getSalesReport(from, to);

      setRows(response.data);
      setExpanded(new Set());
      setError(
        response.success ? "" : response.message || "Failed to load sales",
      );
    } catch (err) {
      console.error("Sales report error:", err);
      setRows([]);
      setExpanded(new Set());
      setError(err instanceof Error ? err.message : "Failed to load sales");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const toggleRow = useCallback((key: string) => {
    if (!key) return;

    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const allExpanded =
    rows.length > 0 && expanded.size === rows.filter((r) => r.invoiceNo).length;

  const toggleAll = () => {
    setExpanded(
      allExpanded ? new Set() : new Set(rows.map((r) => r.invoiceNo))
    );
  };

  /**
   * Rows fed to the grid: the invoice lines, with a detail row inserted
   * directly under each expanded invoice.
   */
  const gridRows = useMemo<SalesGridRow[]>(() => {
    const list: SalesGridRow[] = [];

    rows.forEach((invoice) => {
      list.push(invoice);

      if (expanded.has(invoice.invoiceNo)) {
        list.push({ ...invoice, __detail: true });
      }
    });

    return list;
  }, [rows, expanded]);

  /** Expander column rendered inside the invoice grid. */
  const ExpandCell = (params: ICellRendererParams<SalesGridRow>) => {
    const key = invoiceKey(params.data);

    if (!key) return null;

    const isOpen = expanded.has(key);

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleRow(key);
        }}
        title={isOpen ? "Hide details" : "Show details"}
        className="flex h-5 w-5 items-center justify-center rounded text-[#64748B] hover:bg-[#10673E]/10 hover:text-[#10673E]"
      >
        {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
      </button>
    );
  };

  const columnDefs = useMemo<ColDef<SalesGridRow>[]>(
    () => [
      {
        headerName: "",
        colId: "expander",
        width: 48,
        minWidth: 48,
        maxWidth: 48,
        sortable: false,
        filter: false,
        resizable: false,
        cellRenderer: ExpandCell,
        cellClass: "flex items-center",
      },
      {
        field: "invoiceNo",
        headerName: "Invoice No",
        minWidth: 160,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "invoiceDate",
        headerName: "Date",
        minWidth: 120,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateOnly(params.value ?? ""),
      },
      {
        field: "invoiceCreatedTime",
        headerName: "Time",
        minWidth: 110,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => timeOnly(params.value ?? ""),
      },
      {
        field: "paymentType",
        headerName: "Payment Type",
        minWidth: 140,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "totalProductPrice",
        headerName: "Product Price",
        minWidth: 130,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "discountAmount",
        headerName: "Discount",
        minWidth: 110,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "vat",
        headerName: "VAT",
        minWidth: 100,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "adjustmentAmount",
        headerName: "Adjustment",
        minWidth: 120,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "totalPayableAmount",
        headerName: "Payable",
        minWidth: 120,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "totalReceivedAmount",
        headerName: "Received",
        minWidth: 120,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
    ],
    // ExpandCell/toggleRow depend on `expanded`; re-create columns so it re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expanded, toggleRow]
  );

  const defaultColDef = useMemo<ColDef<SalesGridRow>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
    }),
    []
  );

  /**
   * Excel rows: every invoice, plus its product lines for the rows that are
   * open (mode "expanded") or for every row (mode "all").
   */
  const exportReport = (mode: "expanded" | "all") => {
    const dataRows: (string | number)[][] = [];
    const rowStyles: (string | undefined)[] = [];

    /* Header of the product block, repeated under every invoice. */
    const productHeaders = [
      "Product Name",
      "Product Description",
      "Barcode",
      "Quantity",
      "Unit Price",
      "Total Price",
      "Unit Price Ex.Vat",
      "Total Price Ex.Vat",
      "After Discount",
      "Discount Amount",
      "Vat Amount",
      "VAT%",
    ];

    rows.forEach((s) => {
      dataRows.push([
        s.invoiceNo,
        dateOnly(s.invoiceDate),
        timeOnly(s.invoiceCreatedTime),
        s.totalProductPrice,
        s.paymentType,
        s.totalPayableAmount,
        s.totalReceivedAmount,
        s.discountType,
        s.discountAmount,
        s.adjustmentAmount,
        s.vat,
        s.cashReceived,
        s.cashRefund,
        s.cardPaymentAmount,
        s.mobilePaymentAmount,
        s.voucherAmount,
      ]);
      rowStyles.push(undefined);

      if (mode === "all" || expanded.has(s.invoiceNo)) {
        if (s.products.length > 0) {
          dataRows.push(productHeaders);
          rowStyles.push("bold");
        }

        s.products.forEach((p) => {
          dataRows.push([
            p.productName,
            p.productDescription,
            p.barcode,
            p.quantity,
            p.unitPrice,
            p.totalPrice,
            p.unitPriceExVat,
            p.totalPriceExVat,
            p.afterDiscount,
            p.discountAmount,
            p.vatAmount,
            p.vatPercent,
          ]);
          rowStyles.push(undefined);
        });
      }
    });

    exportToExcel({
      sheetName: "Sales",
      fileName: `Sales-Report-${mode}-${startDate}-to-${endDate}`,
      headers: [
        "Invoice No",
        "Invoice Date",
        "Invoice Created Time",
        "Total Product Price",
        "Payment Type",
        "Total Payable Amount",
        "Total Received Amount",
        "Discount Type",
        "Discount Amount",
        "Adjustment Amount",
        "Vat",
        "Cash Received",
        "Cash Refund",
        "Card Payment Amount",
        "Mobile Payment Amount",
        "Voucher Amount",
      ],
      rows: dataRows,
      rowStyles,
      totals: [
        "",
        "",
        "",
        "",
        "Total=",
        rows.reduce((sum, s) => sum + (Number(s.totalPayableAmount) || 0), 0),
      ],
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F5F2EA] p-4 text-sm">
      {/* Report Header */}
      <div className="mb-4 shrink-0">
        <h1 className="text-2xl font-semibold text-[#354536]">Sales Report</h1>

        <p className="mt-1 text-sm text-gray-500">
          Invoice level sales with expandable product details
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Sales Invoices
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading sales..." : `${rows.length} invoices`}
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
              <>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="h-9 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#4B5563] transition-colors hover:border-[#10673E]/40 hover:text-[#10673E]"
                >
                  {allExpanded ? "Collapse All" : "Expand All"}
                </button>

                <ExportButton
                  onClick={() => exportReport("expanded")}
                  loading={isExporting}
                  label="Export Expanded"
                />

                <ExportButton
                  onClick={() => exportReport("all")}
                  loading={isExporting}
                  label="Export All"
                />
              </>
            )}
          </div>
        </div>

        {/* AG Grid */}
        <div className="min-h-0 flex-1">
          {isLoading ? (
            <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
              <Loader2 size={28} className="animate-spin text-[#10673E]/60" />

              <p className="mt-3 text-[13px] font-medium">Loading sales...</p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<SalesGridRow>
                className="sales-report-grid"
                theme={themeBalham}
                rowData={gridRows}
                columnDefs={columnDefs}
                defaultColDef={defaultColDef}
                getRowId={(params) =>
                  `${params.data.invoiceNo}-${params.data.invoiceCreatedTime}-${
                    params.data.__detail ? "detail" : "main"
                  }`
                }
                animateRows={true}
                pagination={true}
                paginationPageSize={20}
                paginationPageSizeSelector={[10, 20, 50, 100]}
                /* The inserted detail row spans the full grid width. */
                isFullWidthRow={(params) => !!params.rowNode.data?.__detail}
                fullWidthCellRenderer={InvoiceDetail}
                getRowHeight={(params) => {
                  if (!params.data?.__detail) return undefined;

                  const products = params.data.products.length;
                  return Math.max(90, 60 + products * 27);
                }}
              />
            </AgGridProvider>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalesReport;
