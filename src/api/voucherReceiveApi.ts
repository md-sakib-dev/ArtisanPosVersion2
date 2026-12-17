
import api from "./axios";

// ======================================================
// PENDING CHALLAN
// ======================================================

export interface PendingChallan {
  referenceNumber: string;
  productInType: string;
  productInTypeName: string;
  inDate: string;
  senderRemarks: string | null;
  fromBranchName?: string;  
}

// ======================================================
// VOUCHER RECEIVE DETAIL
// FRONTEND / NORMALIZED TYPE
// ======================================================

export interface VoucherReceiveDetail {
  voucherSerial: string;
  voucherAmount: number;
  voucherStatus: boolean;
}

// ======================================================
// RAW API VOUCHER RECEIVE DETAIL
// Backend may return voucherAmount as string
// ======================================================

interface VoucherReceiveDetailRaw {
  voucherSerial: string;
  voucherAmount: string | number;
  voucherStatus: boolean;
}

// ======================================================
// GET PENDING CHALLANS
// GET /api/VoucherReceives/pending-chalans
// ======================================================

interface PendingChallansRawResponse {
  success: boolean;
  message: string;
  data: PendingChallan[] | null;
}

export interface PendingChallansResponse {
  success: boolean;
  message: string;
  data: PendingChallan[];
}

export const getPendingChallans =
  async (): Promise<PendingChallansResponse> => {
    const response =
      await api.get<PendingChallansRawResponse>(
        "VoucherReceives/pending-chalans"
      );

    const body = response.data;

    return {
      success: body?.success ?? true,

      message: body?.message ?? "",

      data: Array.isArray(body?.data)
        ? body.data.map((challan) => ({
            referenceNumber:
              challan.referenceNumber,

            productInType:
              challan.productInType,

            productInTypeName:
              challan.productInTypeName,

            inDate:
              challan.inDate,

            senderRemarks:
              challan.senderRemarks ?? null,
            fromBranchName:
              challan.fromBranchName ?? undefined,
          }))
        : [],
    };
  };

// ======================================================
// GET VOUCHERS BY REFERENCE
// GET /api/VoucherReceives/by-reference/{referenceNumber}
// ======================================================

interface VoucherReceiveByReferenceRawResponse {
  success: boolean;
  message: string;
  data: VoucherReceiveDetailRaw[] | null;
  pagination?: unknown;
}

export interface VoucherReceiveDetailsResponse {
  success: boolean;
  message: string;
  data: VoucherReceiveDetail[];
}

export const getVoucherReceiveByReference =
  async (
    referenceNumber: string
  ): Promise<VoucherReceiveDetailsResponse> => {
    const response =
      await api.get<VoucherReceiveByReferenceRawResponse>(
        `VoucherReceives/by-reference/${encodeURIComponent(
          referenceNumber
        )}`
      );

    const body = response.data;

    return {
      success: body?.success ?? true,

      message: body?.message ?? "",

      data: Array.isArray(body?.data)
        ? body.data.map((voucher) => ({
            voucherSerial:
              voucher.voucherSerial,

            // IMPORTANT:
            // Convert API string/number to number
            voucherAmount:
              Number(voucher.voucherAmount),

            voucherStatus:
              Boolean(voucher.voucherStatus),
          }))
        : [],
    };
  };

// ======================================================
// RECEIVE CHALLAN
// PUT /api/VoucherReceives/receive-chalan
// ======================================================

export interface ReceiveChalanPayload {
  referenceNumber: string;
  receiverRemarks: string;
}

export interface ReceiveChalanResponse {
  success: boolean;
  message: string;
}

export const receiveChalan =
  async (
    payload: ReceiveChalanPayload
  ): Promise<ReceiveChalanResponse> => {
    const response =
      await api.put<ReceiveChalanResponse>(
        "VoucherReceives/receive-chalan",
        payload
      );

    return response.data;
  };

// ======================================================
// GIFT VOUCHER RECEIVE REPORT
// GET /api/reports/gift-voucher-receive
// ======================================================

/** One row of GET /api/reports/gift-voucher-receive. */
export interface GiftVoucherReceiveReportRow {
  receiveFrom: string;
  outlet: string;
  challanNo: string;
  receiveTime: string;
  voucherSerial: string;
  voucherAmount: number;
}

export interface GiftVoucherReceiveReportParams {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  pageNumber?: number;
  pageSize?: number;
}

export interface GiftVoucherReceiveReportResponse {
  success: boolean;
  message: string;
  data: GiftVoucherReceiveReportRow[];
  totalCount: number;
}

interface RawGiftVoucherReceiveReportResponse {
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

const mapGiftVoucherReceiveReportRow = (
  row: Record<string, unknown>
): GiftVoucherReceiveReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    receiveFrom: text(row.receiveFrom),
    outlet: text(row.outlet),
    challanNo: text(row.challanNo),
    receiveTime: text(row.receiveTime),
    voucherSerial: text(row.voucherSerial),
    voucherAmount: Number(row.voucherAmount ?? 0),
  };
};

/**
 * GET /api/reports/gift-voucher-receive?startDate=&endDate=
 *
 * Gift voucher receipts between the two dates, one row per voucher.
 * The list is paged server-side, so a wide page is requested to show
 * the whole range in one grid.
 */
export const getGiftVoucherReceiveReport = async (
  params: GiftVoucherReceiveReportParams
): Promise<GiftVoucherReceiveReportResponse> => {
  const response = await api.get<RawGiftVoucherReceiveReportResponse>(
    "reports/gift-voucher-receive",
    {
      params: {
        startDate: params.startDate,
        endDate: params.endDate,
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
    data: rows.map(mapGiftVoucherReceiveReportRow),
    totalCount:
      raw && !Array.isArray(raw)
        ? Number(raw.totalCount ?? rows.length)
        : rows.length,
  };
};

// ======================================================
// GIFT VOUCHER STOCK REPORT
// GET /api/reports/gift-voucher-stock
// ======================================================

/** One row of GET /api/reports/gift-voucher-stock. */
export interface GiftVoucherStockReportRow {
  challanNo: string;
  receiveTime: string;
  voucherSerial: string;
  voucherAmount: number;
}

export interface GiftVoucherStockReportResponse {
  success: boolean;
  message: string;
  data: GiftVoucherStockReportRow[];
  totalCount: number;
}

interface RawGiftVoucherStockReportResponse {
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

const mapGiftVoucherStockReportRow = (
  row: Record<string, unknown>
): GiftVoucherStockReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    challanNo: text(row.challanNo),
    receiveTime: text(row.receiveTime),
    voucherSerial: text(row.voucherSerial),
    voucherAmount: Number(row.voucherAmount ?? 0),
  };
};

/**
 * GET /api/reports/gift-voucher-stock
 *
 * Gift vouchers currently in stock, one row per voucher. Not date
 * filtered; the list is paged server-side, so a wide page is requested
 * to show the whole stock in one grid.
 */
export const getGiftVoucherStockReport =
  async (): Promise<GiftVoucherStockReportResponse> => {
    const response = await api.get<RawGiftVoucherStockReportResponse>(
      "reports/gift-voucher-stock"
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
      data: rows.map(mapGiftVoucherStockReportRow),
      totalCount:
        raw && !Array.isArray(raw)
          ? Number(raw.totalCount ?? rows.length)
          : rows.length,
    };
  };
