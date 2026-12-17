import api from "./axios";

/**
 * One record of GET /api/Discounts.
 */
export interface DiscountRecord {
  discountId: number;
  discountCode: string;
  discountName: string;
  discountType: string; // "PERCENTAGE" | "FIXED"
  discountValue: number;
  maximumDiscountAmount: number;
  minimumSaleAmount: number;
  startDate: string; // ISO datetime
  endDate: string | null; // ISO datetime, null = no end
  activeSts: number; // 1 = active, 0 = inactive
}

/**
 * Body of POST /api/Discounts and PUT /api/Discounts/{discountId}
 * (backend Discount create DTO — no discountId; the ID travels in
 * the URL for updates and is assigned by the backend on create).
 *
 * Dates are ISO UTC datetimes ("2026-10-31T18:00:00.000Z").
 * endDate is null when the discount has no end date.
 */
export interface DiscountPayload {
  discountCode: string;
  discountName: string;
  discountType: string;
  discountValue: number;
  maximumDiscountAmount: number;
  minimumSaleAmount: number;
  startDate: string;
  endDate: string | null;
  activeSts: number;
}

/** Standard envelope used by the other APIs (success/message/data). */
export interface DiscountMutationResponse {
  success: boolean;
  message: string;
  data: unknown;
  pagination: null;
}

export interface DiscountListResponse {
  success: boolean;
  message: string;
  data: DiscountRecord[] | { items: DiscountRecord[] };
  pagination: null;
}

/* ------------------------------------------------------------------ */
/* GET /api/reports/discount-list — Discount List report               */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/discount-list. */
export interface DiscountListReportRow {
  discountId: number;
  discountCode: string;
  discountName: string;
  discountType: string;
  discountValue: number;
  maximumDiscountAmount: number | null;
  minimumSaleAmount: number | null;
  startDate: string;
  endDate: string;
  currentStatus: string;
}

export interface DiscountListReportResponse {
  success: boolean;
  message: string;
  data: DiscountListReportRow[];
}

const reportText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

const reportNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Null/absent stays null (the backend sends null = no limit). */
const reportNumberOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** Map one raw row to the report read model (tolerant of field drift). */
const mapDiscountListRow = (
  row: Record<string, unknown>
): DiscountListReportRow => {
  const status = row.currentStatus ?? row.activeSts ?? row.status;

  return {
    discountId: reportNumber(row.discountId ?? row.id),
    discountCode: reportText(row.discountCode),
    discountName: reportText(row.discountName ?? row.name),
    discountType: reportText(row.discountType),
    discountValue: reportNumber(row.discountValue),
    maximumDiscountAmount: reportNumberOrNull(row.maximumDiscountAmount),
    minimumSaleAmount: reportNumberOrNull(row.minimumSaleAmount),
    startDate: reportText(row.startDate),
    endDate: reportText(row.endDate),
    currentStatus:
      typeof status === "number"
        ? status === 1
          ? "Active"
          : "Inactive"
        : reportText(status),
  };
};

/** GET /api/reports/discount-list — every discount for the discount report. */
export const getDiscountListReport =
  async (): Promise<DiscountListReportResponse> => {
    const response = await api.get<{
      success?: boolean;
      message?: string;
      data?:
        | Record<string, unknown>[]
        | { items?: Record<string, unknown>[] }
        | null;
    }>("reports/discount-list");

    const body = response.data;

    let rows: Record<string, unknown>[] = [];

    const raw = body?.data;
    if (Array.isArray(raw)) {
      rows = raw;
    } else if (raw && typeof raw === "object" && Array.isArray(raw.items)) {
      rows = raw.items;
    }

    return {
      success: body?.success ?? true,
      message: body?.message ?? "",
      data: rows.map(mapDiscountListRow),
    };
  };

/** GET /api/Discounts — all discounts. */
export const getDiscounts = async (): Promise<DiscountListResponse> => {
  const response = await api.get<DiscountListResponse>("Discounts");

  return response.data;
};

/** Flatten the observed list shapes: plain array or { items: [...] }. */
export const extractDiscountList = (
  body: DiscountListResponse["data"] | undefined
): DiscountRecord[] => {
  if (Array.isArray(body)) return body;

  if (body && typeof body === "object" && "items" in body) {
    return body.items ?? [];
  }

  return [];
};

/** POST /api/Discounts — create a discount. */
export const createDiscount = async (
  discount: DiscountPayload
): Promise<DiscountMutationResponse> => {
  const response = await api.post<DiscountMutationResponse>(
    "Discounts",
    discount
  );

  return response.data;
};

/** PUT /api/Discounts/{discountId} — update an existing discount. */
export const updateDiscount = async (
  discountId: number,
  discount: DiscountPayload
): Promise<DiscountMutationResponse> => {
  const response = await api.put<DiscountMutationResponse>(
    `Discounts/${discountId}`,
    discount
  );

  return response.data;
};
