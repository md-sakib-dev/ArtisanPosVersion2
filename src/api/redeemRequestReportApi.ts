import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/redeem-request. */
export interface RedeemRequestReportRow {
  redeemType: string;
  referenceNo: string;
  contactNo: string;
  amount: number;
  expiryDate: string;
  createdBy: number | null;
  createdAt: string;
  checkedBy: number | null;
  checkedAt: string;
  verifiedAt: string;
  redeemedAt: string;
}

export interface RedeemRequestReportResponse {
  success: boolean;
  message: string;
  data: RedeemRequestReportRow[];
}

/* ------------------------------------------------------------------ */
/* Mapping                                                             */
/* ------------------------------------------------------------------ */

const text = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

const num = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const numOrNull = (value: unknown): number | null =>
  value === null || value === undefined || value === ""
    ? null
    : num(value);

const mapRow = (row: Record<string, unknown>): RedeemRequestReportRow => ({
  redeemType: text(row.redeemType),
  referenceNo: text(row.referenceNo),
  contactNo: text(row.contactNo),
  amount: num(row.amount),
  expiryDate: text(row.expiryDate),
  createdBy: numOrNull(row.createdBy),
  createdAt: text(row.createdAt),
  checkedBy: numOrNull(row.checkedBy),
  checkedAt: text(row.checkedAt),
  verifiedAt: text(row.verifiedAt),
  redeemedAt: text(row.redeemedAt),
});

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

/**
 * GET /api/reports/redeem-request?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 * Rows live under data.items[].
 */
export const getRedeemRequestReport = async (
  startDate: string,
  endDate: string
): Promise<RedeemRequestReportResponse> => {
  const response = await api.get<{
    success?: boolean;
    message?: string;
    data?:
      | Record<string, unknown>[]
      | { items?: Record<string, unknown>[] }
      | null;
  }>("reports/redeem-request", { params: { startDate, endDate } });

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
    data: rows.map(mapRow),
  };
};
