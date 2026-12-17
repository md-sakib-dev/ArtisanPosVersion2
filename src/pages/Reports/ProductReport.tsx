import {useEffect, useMemo, useState} from 'react';
import {
  AllCommunityModule,
  themeBalham,
  type ColDef,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { Loader2 } from "lucide-react";
import {
  getProductListReport,
  type ProductListReportRow,
} from "../../api/productApi";
import ExportButton from "../../components/ExportButton";
import { useExcelExport } from "../../hooks/useExcelExport";

const ProductReport = () => {
  const { exportToExcel, isExporting } = useExcelExport();

  const [rows, setRows] = useState<ProductListReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  // GET /api/reports/product-list
  useEffect(() => {
    if (loadKey === 0) return;

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const response = await getProductListReport();

        if (cancelled) return;

        setRows(response.data);
        setError(
          response.success
            ? ""
            : response.message || "Failed to load the product list",
        );
      } catch (err) {
        console.error("Product list report error:", err);
        if (cancelled) return;

        setRows([]);
        setError(
          err instanceof Error ? err.message : "Failed to load the product list",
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

  const columnDefs = useMemo<ColDef<ProductListReportRow>[]>(
    () => [
      {
        field: "shortName",
        headerName: "Product Name",
        minWidth: 180,
        flex: 1.5,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "barcode",
        headerName: "Barcode",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productGroup",
        headerName: "Group",
        minWidth: 100,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productType",
        headerName: "Type",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productCategory",
        headerName: "Category",
        minWidth: 110,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productStyle",
        headerName: "Style",
        minWidth: 130,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productBrand",
        headerName: "Brand Name",
        minWidth: 120,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productSize",
        headerName: "Size",
        minWidth: 100,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productColor",
        headerName: "Color",
        minWidth: 100,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "productSeason",
        headerName: "Season",
        minWidth: 100,
        filter: "agTextColumnFilter",
        floatingFilter: true,
      },
      {
        field: "quantity",
        headerName: "Qty",
        minWidth: 90,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        type: "numericColumn",
        valueFormatter: (params) =>
          params.value != null ? Number(params.value).toLocaleString() : "",
      },
      {
        field: "salesPrice",
        headerName: "Price",
        minWidth: 100,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        type: "numericColumn",
        valueFormatter: (params) =>
          params.value != null
            ? Number(params.value).toLocaleString()
            : "",
      },
      {
        field: "vatPercent",
        headerName: "Vat%",
        minWidth: 90,
        filter: "agNumberColumnFilter",
        floatingFilter: true,
        type: "numericColumn",
        valueFormatter: (params) =>
          params.value != null ? `${params.value}` : "",
      },
      {
        field: "fullName",
        headerName: "Product Description",
        minWidth: 350,
        flex: 2,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        wrapText: true,
        autoHeight: true,
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef<ProductListReportRow>>(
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
          Product Report
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Search, filter and sort product information
        </p>
      </div>

      {/* Report Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-white p-3 shadow-sm">

        {/* Card Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Product List
            </h2>

            <p className="text-sm text-gray-500">
              {isLoading ? "Loading products..." : `${rows.length} products`}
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
                  sheetName: "Products",
                  fileName: `Product-Report-${new Date().toISOString().slice(0, 10)}`,
                  headers: [
                    "Product Name",
                    "Barcode",
                    "Group",
                    "Type",
                    "Category",
                    "Style",
                    "Brand Name",
                    "Size",
                    "Color",
                    "Season",
                    "Qty",
                    "Price",
                    "Vat%",
                    "Product Description",
                  ],
                  rows: rows.map((p) => [
                    p.shortName,
                    p.barcode,
                    p.productGroup,
                    p.productType,
                    p.productCategory,
                    p.productStyle,
                    p.productBrand,
                    p.productSize,
                    p.productColor,
                    p.productSeason,
                    p.quantity,
                    p.salesPrice,
                    p.vatPercent,
                    p.fullName,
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
                Loading products...
              </p>
            </div>
          ) : (
            <AgGridProvider modules={[AllCommunityModule]}>
              <AgGridReact<ProductListReportRow>
                className="product-report-grid"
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

export default ProductReport;