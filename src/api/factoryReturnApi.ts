import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

/**
 * One factory return record — mirrors the ProductOut master rows
 * returned by GET /api/FactoryReturns.
 */
export interface FactoryReturn {
  productOutMasterId: number;
  referenceNumber: string; // e.g. VT26225 / MRT333
  productOutType: string;
  outFromBranchId: number;
  outToBranchId: number;
  outDate: string; // ISO date-time
  remarks: string | null;
  checkedBy: number | null;
  checkedAt: string | null; // ISO date-time
  checkStatus: number; // 0 = pending, 1 = checked
  checkRemarks: string | null;
  activeStatus: number;
}

/* ------------------------------------------------------------------ */
/* GET /api/FactoryReturns                                              */
/* ------------------------------------------------------------------ */

/*
 * The list endpoint is seen returning a paged wrapper:
 *   { success, message, data: { items: FactoryReturn[] } }
 * Normalize to always expose a flat FactoryReturn[] in data
 * (same defensive pattern as branchApi.getBranches).
 */
interface RawFactoryReturnsResponse {
  success: boolean;
  message: string;
  data: FactoryReturn[] | { items?: FactoryReturn[] } | null;
}

export interface FactoryReturnsResponse {
  success: boolean;
  message: string;
  data: FactoryReturn[];
}

/** GET /api/FactoryReturns — list of factory returns. */
export const getFactoryReturns = async (): Promise<FactoryReturnsResponse> => {
  const response = await api.get<RawFactoryReturnsResponse>("FactoryReturns");
  const body = response.data;
  const raw = body?.data;
  const list: FactoryReturn[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.items)
      ? raw.items
      : [];
  return {
    success: body?.success ?? true,
    message: body?.message ?? "",
    data: list,
  };
};

/* ------------------------------------------------------------------ */
/* POST /api/FactoryReturns                                             */
/* ------------------------------------------------------------------ */

/** One detail row of the save payload. */
export interface FactoryReturnDetailDto {
  productId: number;
  barcode: string;
  sentQty: number;
}

/** POST /api/FactoryReturns body — master + details. */
export interface SaveFactoryReturnPayload {
  master: {
    /* referenceNumber is not sent — the backend generates it. */
    productOutType: string;
    outFromBranchId: number;
    outToBranchId: number;
    outDate: string; // ISO date-time
    remarks: string;
  };
  details: FactoryReturnDetailDto[];
}

export interface SaveFactoryReturnResponse {
  success: boolean;
  message: string;
}

/** POST /api/FactoryReturns — save a factory return. */
export const saveFactoryReturn = async (
  payload: SaveFactoryReturnPayload
): Promise<SaveFactoryReturnResponse> => {
  console.log("saveFactoryReturn payload:", payload);
  const response = await api.post<SaveFactoryReturnResponse>(
    "FactoryReturns",
    payload
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* Factory Return Report                                               */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/factory-return. */
export interface FactoryReturnReportRow {
  returnFor: string;
  factoryReturnNo: string;
  returnQuantity: number;
  productName: string;
  barcode: string;
  productDescription: string;
  group: string;
  type: string;
  style: string;
  category: string;
  brand: string;
  size: string;
  color: string;
  remarks: string;
  returnDate: string;
}

export interface FactoryReturnReportResponse {
  success: boolean;
  message: string;
  data: FactoryReturnReportRow[];
  totalCount: number;
}

interface RawFactoryReturnReportResponse {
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

const mapFactoryReturnReportRow = (
  row: Record<string, unknown>
): FactoryReturnReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    returnFor: text(row.returnFor),
    factoryReturnNo: text(row.factoryReturnNo),
    returnQuantity: Number(row.returnQuantity ?? 0),
    productName: text(row.productName),
    barcode: text(row.barcode),
    productDescription: text(row.productDescription),
    group: text(row.group),
    type: text(row.type),
    style: text(row.style),
    category: text(row.category),
    brand: text(row.brand),
    size: text(row.size),
    color: text(row.color),
    remarks: text(row.remarks),
    returnDate: text(row.returnDate),
  };
};

/**
 * GET /api/reports/factory-return
 *
 * Factory returns, one row per returned product. Not date filtered;
 * the list is paged server-side, so a wide page is requested to show
 * the whole report in one grid.
 */
export const getFactoryReturnReport =
  async (): Promise<FactoryReturnReportResponse> => {
    const response = await api.get<RawFactoryReturnReportResponse>(
      "reports/factory-return"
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
      data: rows.map(mapFactoryReturnReportRow),
      totalCount:
        raw && !Array.isArray(raw)
          ? Number(raw.totalCount ?? rows.length)
          : rows.length,
    };
  };
