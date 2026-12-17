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
  getProductReturnReport,
  type ProductReturnReportRow,
} from "../../api/productReturnReportApi";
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

/** Stable row key — return request numbers are unique. */
const returnKey = (row: ProductReturnReportRow | undefined): string =>
  row?.returnRequestNo ?? "";

/**
 * Grid row: a return request line, or its expanded detail line (`__detail`).
 * The detail line is a real data row so the grid gives it a definite
 * height when it is rendered as a full-width row.
 */
interface ReturnGridRow extends ProductReturnReportRow {
  __detail?: boolean;
}

/* ------------------------------------------------------------------ */
/* Expanded-row detail (full-width row renderer)                       */
/* ------------------------------------------------------------------ */

function ReturnDetail(params: ICellRendererParams<ReturnGridRow>) {
  const row = params.data;

  if (!row) return null;

  return (
    <div className="h-full overflow-auto bg-[#FCFCFA] px-4 py-3">
      {/* Product lines */}
      {row.products.length === 0 ? (
        <p className="text-[12.5px] text-[#94A3B8]">
          No product lines on this return.
        </p>
      ) : (
        <table className="w-full border-collapse bg-white text-[12.5px]">
          <thead className="bg-[#F8FAF7]">
            <tr className="border-b border-[#E5E7EB] text-left text-[11px] uppercase tracking-wide text-gray-500">
              <th className="px-3 py-2">Product</th>
              <th className="px-3 py-2">Invoice No</th>
              <th className="px-3 py-2">Barcode</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">Disc. %</th>
              <th className="px-3 py-2 text-right">Unit after Disc.</th>
              <th className="px-3 py-2 text-right">Total after Disc.</th>
              <th className="px-3 py-2 text-right">Unit VAT</th>
              <th className="px-3 py-2 text-right">Unit VAT after Disc.</th>
              <th className="px-3 py-2 text-right">VAT %</th>
            </tr>
          </thead>
          <tbody>
            {row.products.map((p, i) => (
              <tr
                key={`${p.barcode}-${p.invoiceNo}-${i}`}
                className="border-b border-[#F1F5F9] last:border-b-0"
              >
                <td className="px-3 py-1.5 font-medium text-[#1F2937]">
                  {p.productName}
                </td>
                <td className="px-3 py-1.5 text-[#6B7280]">{p.invoiceNo}</td>
                <td className="px-3 py-1.5 text-[#6B7280]">{p.barcode}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">{p.qty}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.unitPrice)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.totalPrice)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {p.discountPercent}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.unitPriceAfterDiscount)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.totalPriceAfterDiscount)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.unitVAT)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(p.unitVATAfterDiscount)}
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

const ProductReturnReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [startDate, setStartDate] = useState(toInputDate(firstOfMonth));
  const [endDate, setEndDate] = useState(toInputDate(today));

  const [rows, setRows] = useState<ProductReturnReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // GET /api/reports/product-return-report?startDate=&endDate=
  const load = useCallback(async (from: string, to: string) => {
    setIsLoading(true);
    setError("");

    try {
      const response = await getProductReturnReport(from, to);

      setRows(response.data);
      setExpanded(new Set());
      setError(
        response.success
          ? ""
          : response.message || "Failed to load product returns"
      );
    } catch (err) {
      console.error("Product return report error:", err);
      setRows([]);
      setExpanded(new Set());
      setError(
        err instanceof Error ? err.message : "Failed to load product returns"
      );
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
    rows.length > 0 &&
    expanded.size === rows.filter((r) => r.returnRequestNo).length;

  const toggleAll = () => {
    setExpanded(
      allExpanded ? new Set() : new Set(rows.map((r) => r.returnRequestNo))
    );
  };

  /**
   * Rows fed to the grid: the return requests, with a detail row inserted
   * directly under each expanded request.
   */
  const gridRows = useMemo<ReturnGridRow[]>(() => {
    const list: ReturnGridRow[] = [];

    rows.forEach((row) => {
      list.push(row);

      if (expanded.has(row.returnRequestNo)) {
        list.push({ ...row, __detail: true });
      }
    });

    return list;
  }, [rows, expanded]);

  /** Expander column rendered inside the return grid. */
  const ExpandCell = (params: ICellRendererParams<ReturnGridRow>) => {
    const key = returnKey(params.data);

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

  const columnDefs = useMemo<ColDef<ReturnGridRow>[]>(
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
        field: "returnRequestNo",
        headerName: "Return Request No",
        minWidth: 170,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "customerContactNumber",
        headerName: "Customer Contact",
        minWidth: 150,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "createdAt",
        headerName: "Date",
        minWidth: 120,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => dateOnly(params.value ?? ""),
      },
      {
        field: "createdAt",
        headerName: "Time",
        colId: "createdTime",
        minWidth: 110,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => timeOnly(params.value ?? ""),
      },
      {
        field: "productPrice",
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
        field: "priceAfterDiscount",
        headerName: "After Discount",
        minWidth: 140,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "vatBeforeDiscount",
        headerName: "VAT Before Disc.",
        minWidth: 150,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "vatAfterDiscount",
        headerName: "VAT After Disc.",
        minWidth: 140,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "grossValue",
        headerName: "Gross Value",
        minWidth: 130,
        type: "numericColumn",
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        valueFormatter: (params) => money(Number(params.value ?? 0)),
      },
      {
        field: "returnType",
        headerName: "Return Type",
        minWidth: 140,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "retRefNo",
        headerName: "Ref No",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "refundType",
        headerName: "Refund Type",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
    ],
    // ExpandCell/toggleRow depend on `expanded`; re-create columns so it re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expanded, toggleRow]
  );

  const defaultColDef = useMemo<ColDef<ReturnGridRow>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
    }),
    []
  );

  /**
   * Excel rows: every return request, plus its product lines for the rows
   * that are open (mode "expanded") or for every row (mode "all").
   */
  const exportReport = (mode: "expanded" | "all") => {
    const dataRows: (string | number)[][] = [];
    const rowStyles: (string | undefined)[] = [];

    /* Header of the product block, repeated under every return request. */
    const productHeaders = [
      "Product Name",
      "Invoice No",
      "Barcode",
      "Quantity",
      "Unit Price",
      "Total Price",
      "Discount %",
      "Unit Price After Disc.",
      "Total Price After Disc.",
      "Unit Vat",
      "Unit Vat After Disc.",
      "VAT%",
    ];

    rows.forEach((r) => {
      dataRows.push([
        r.returnRequestNo,
        r.customerContactNumber,
        dateOnly(r.createdAt),
        timeOnly(r.createdAt),
        r.productPrice,
        r.discountAmount,
        r.priceAfterDiscount,
        r.vatBeforeDiscount,
        r.vatAfterDiscount,
        r.grossValue,
        r.returnType,
        r.retRefNo,
        r.refundType,
      ]);
      rowStyles.push(undefined);

      if (mode === "all" || expanded.has(r.returnRequestNo)) {
        if (r.products.length > 0) {
          dataRows.push(productHeaders);
          rowStyles.push("bold");
        }

        r.products.forEach((p) => {
          dataRows.push([
            p.productName,
            p.invoiceNo,
            p.barcode,
            p.qty,
            p.unitPrice,
            p.totalPrice,
            p.discountPercent,
            p.unitPriceAfterDiscount,
            p.totalPriceAfterDiscount,
            p.unitVAT,
            p.unitVATAfterDiscount,
            p.vatPercent,
          ]);
          rowStyles.push(undefined);
        });
      }
    });

    exportToExcel({
      sheetName: "Product Returns",
      fileName: `Product-Return-Report-${mode}-${startDate}-to-${endDate}`,
      headers: [
        "Return Request No",
        "Customer Contact",
        "Date",
        "Time",
        "Product Price",
        "Discount",
        "After Discount",
        "Vat Before Discount",
        "Vat After Discount",
        "Gross Value",
        "Return Type",
        "Ref No",
        "Refund Type",
      ],
      rows: dataRows,
      rowStyles,
      totals: [
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "Total=",
        rows.reduce((sum, r) => sum + (Number(r.grossValue) || 0), 0),
      ],
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F5F2EA] p-4 text-sm">
      {/* Report Header */}
      <div className="mb-4 shrink-0">
        <h1 className="text-2xl font-semibold text-[#354536]">
          Product Return Report
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Product returns by date with expandable product details
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">
        {/* Card Header */}
        <div className="mb-3 flex shrink-0 flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Product Returns
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading
                ? "Loading product returns..."
                : `${rows.length} return requests`}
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

              <p className="mt-3 text-[13px] font-medium">
                Loading product returns...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<ReturnGridRow>
                className="product-return-report-grid"
                theme={themeBalham}
                rowData={gridRows}
                columnDefs={columnDefs}
                defaultColDef={defaultColDef}
                getRowId={(params) =>
                  `${params.data.returnRequestNo}-${
                    params.data.__detail ? "detail" : "main"
                  }`
                }
                animateRows={true}
                pagination={true}
                paginationPageSize={20}
                paginationPageSizeSelector={[10, 20, 50, 100]}
                /* The inserted detail row spans the full grid width. */
                isFullWidthRow={(params) => !!params.rowNode.data?.__detail}
                fullWidthCellRenderer={ReturnDetail}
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

export default ProductReturnReport;
