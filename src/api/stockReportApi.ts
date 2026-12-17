import api from "./axios";

/* ------------------------------------------------------------------ */
/* Stock Valuation Report                                              */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/stock-valuation */
export interface StockValuationReportRow {
  productName: string;
  barcode: string;
  productDescription: string;
  group: string;
  type: string;
  category: string;
  style: string;
  brand: string;
  size: string;
  color: string;
  vatPercent: number;
  productQuantity: number;
  productPrice: number;
  totalPrice: number;
}

export interface StockValuationReportResponse {
  success: boolean;
  message: string;
  data: StockValuationReportRow[];
  totalCount: number;
}

interface RawStockValuationReportResponse {
  success?: boolean;
  message?: string;
  data?:
    | Record<string, unknown>[]
    | {
        items?: Record<string, unknown>[];
        totalCount?: number;
      }
    | null;
}

const mapStockValuationReportRow = (
  row: Record<string, unknown>
): StockValuationReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    productName: text(row.productName),
    barcode: text(row.barcode),
    productDescription: text(row.productDescription),
    group: text(row.group),
    type: text(row.type),
    category: text(row.category),
    style: text(row.style),
    brand: text(row.brand),
    size: text(row.size),
    color: text(row.color),
    vatPercent: Number(row.vatPercent ?? 0),
    productQuantity: Number(row.productQuantity ?? 0),
    productPrice: Number(row.productPrice ?? 0),
    totalPrice: Number(row.totalPrice ?? 0),
  };
};

/**
 * GET /api/reports/stock-valuation
 *
 * Current stock valuation, one row per product, with VAT, quantity,
 * unit price and the total value of that stock line.
 */
export const getStockValuationReport =
  async (): Promise<StockValuationReportResponse> => {
    const response = await api.get<RawStockValuationReportResponse>(
      "reports/stock-valuation"
    );

    const body = response.data;
    const raw = body?.data;

    const rows: Record<string, unknown>[] = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.items)
        ? raw.items
        : [];

    return {
      success: body?.success ?? true,
      message: body?.message ?? "",
      data: rows.map(mapStockValuationReportRow),
      totalCount:
        raw && !Array.isArray(raw)
          ? Number(raw.totalCount ?? rows.length)
          : rows.length,
    };
  };

/* ------------------------------------------------------------------ */
/* Stock Summary Report                                                */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/stock-summary */
export interface StockSummaryReportRow {
  type: string;
  quantity: number;
  totalPrice: number;
}

export interface StockSummaryReportParams {
  pageNumber?: number;
  pageSize?: number;
}

export interface StockSummaryReportResponse {
  success: boolean;
  message: string;
  data: StockSummaryReportRow[];
  totalCount: number;
}

interface RawStockSummaryReportResponse {
  success?: boolean;
  message?: string;
  data?:
    | Record<string, unknown>[]
    | {
        items?: Record<string, unknown>[];
        totalCount?: number;
      }
    | null;
}

const mapStockSummaryReportRow = (
  row: Record<string, unknown>
): StockSummaryReportRow => ({
  type: typeof row.type === "string" ? row.type : row.type == null ? "" : String(row.type),
  quantity: Number(row.quantity ?? 0),
  totalPrice: Number(row.totalPrice ?? 0),
});

/**
 * GET /api/reports/stock-summary
 *
 * Stock grouped per product type with the total quantity and value.
 * Paged server-side, so a wide page is requested to show the whole
 * report in one grid.
 */
export const getStockSummaryReport = async (
  params: StockSummaryReportParams = {}
): Promise<StockSummaryReportResponse> => {
  const response = await api.get<RawStockSummaryReportResponse>(
    "reports/stock-summary",
    {
      params: {
        pageNumber: params.pageNumber ?? 1,
        pageSize: params.pageSize ?? 1000,
      },
    }
  );

  const body = response.data;
  const raw = body?.data;

  const rows: Record<string, unknown>[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.items)
      ? raw.items
      : [];

  return {
    success: body?.success ?? true,
    message: body?.message ?? "",
    data: rows.map(mapStockSummaryReportRow),
    totalCount:
      raw && !Array.isArray(raw)
        ? Number(raw.totalCount ?? rows.length)
        : rows.length,
  };
};
