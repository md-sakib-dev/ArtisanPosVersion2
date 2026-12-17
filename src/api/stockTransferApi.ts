import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Master section of POST /api/StockTransfers. */
export interface StockTransferMasterDto {
  productOutType: string;
  outFromBranchId: number;
  outToBranchId: number;
  outDate: string;
  remarks: string;
}

/** One detail row of POST /api/StockTransfers. */
export interface StockTransferDetailDto {
  productId: number;
  barcode: string;
  sentQty: number;
}

export interface StockTransferRequestDto {
  master: StockTransferMasterDto;
  details: StockTransferDetailDto[];
}

export interface StockTransferResponse {
  success: boolean;
  message: string;
  data: unknown;
  pagination: null;
}

/* ------------------------------------------------------------------ */
/* Save                                                                */
/* ------------------------------------------------------------------ */

/**
 * POST /api/StockTransfers — save a stock transfer.
 *
 * master.outFromBranchId must be the logged-in user's branchId;
 * outToBranchId the destination selected in the dropdown.
 */
export const createStockTransfer = async (
  dto: StockTransferRequestDto
): Promise<StockTransferResponse> => {
  console.log("createStockTransfer dto:", dto);
  const response = await api.post<StockTransferResponse>(
    "StockTransfers",
    dto
  );

  return {
    success: response.data?.success ?? false,
    message: response.data?.message ?? "",
    data: response.data?.data ?? null,
    pagination: null,
  };
};

/* ------------------------------------------------------------------ */
/* Stock Transfer Report                                               */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/stock-transfer. */
export interface StockTransferReportRow {
  transferTime: string;
  transferTo: string;
  stockTransferNo: string;
  barcode: string;
  productName: string;
  price: number;
  transferQty: number;
  group: string;
  type: string;
  category: string;
  style: string;
  brand: string;
  size: string;
  color: string;
  remarks: string;
}

export interface StockTransferReportParams {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  pageNumber?: number;
  pageSize?: number;
}

export interface StockTransferReportResponse {
  success: boolean;
  message: string;
  data: StockTransferReportRow[];
  totalCount: number;
}

interface RawStockTransferReportResponse {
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

const mapStockTransferReportRow = (
  row: Record<string, unknown>
): StockTransferReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    transferTime: text(row.transferTime),
    transferTo: text(row.transferTo),
    stockTransferNo: text(row.stockTransferNo),
    barcode: text(row.barcode),
    productName: text(row.productName),
    price: Number(row.price ?? 0),
    transferQty: Number(row.transferQty ?? 0),
    group: text(row.group),
    type: text(row.type),
    category: text(row.category),
    style: text(row.style),
    brand: text(row.brand),
    size: text(row.size),
    color: text(row.color),
    remarks: text(row.remarks),
  };
};

/**
 * GET /api/reports/stock-transfer?startDate=&endDate=
 *
 * Stock transfers between the two dates, one row per transferred
 * product. The list is paged server-side, so a wide page is requested
 * to show the whole range in one grid.
 */
export const getStockTransferReport = async (
  params: StockTransferReportParams
): Promise<StockTransferReportResponse> => {
  const response = await api.get<RawStockTransferReportResponse>(
    "reports/stock-transfer",
    {
      params: {
        startDate: params.startDate,
        endDate: params.endDate,
        // pageNumber: params.pageNumber ?? 1,
        // pageSize: params.pageSize ?? 1000,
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
    data: rows.map(mapStockTransferReportRow),
    totalCount:
      raw && !Array.isArray(raw)
        ? Number(raw.totalCount ?? rows.length)
        : rows.length,
  };
};
