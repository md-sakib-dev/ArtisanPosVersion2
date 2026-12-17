import api from "./axios";

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** Voucher type name; empty when the backend does not send one. */
const readVoucherType = (row: Record<string, unknown>): string => {
  const raw = row.voucherTypeName ?? row.voucherType;

  if (raw && typeof raw === "object") {
    const nested = raw as Record<string, unknown>;
    return String(nested.voucherTypeName ?? nested.name ?? "");
  }

  return raw ? String(raw) : "";
};

export interface VoucherValidateResponse {
  isValid: boolean;
  voucherAmount: number;
  voucherType: string;
}

/**
 * Read { isValid, voucherAmount, voucherType } from the body, tolerating a
 * { data: { ... } } wrapper.
 */
const readValidateResponse = (body: unknown): VoucherValidateResponse => {
  const empty: VoucherValidateResponse = {
    isValid: false,
    voucherAmount: 0,
    voucherType: "",
  };

  if (!body || typeof body !== "object") {
    return empty;
  }

  const record = body as Record<string, unknown>;

  if (record.isValid !== undefined) {
    return {
      isValid: Boolean(record.isValid),
      voucherAmount: Number(record.voucherAmount ?? 0) || 0,
      voucherType: readVoucherType(record),
    };
  }

  const inner = record.data;
  if (inner && typeof inner === "object") {
    const nested = inner as Record<string, unknown>;

    if (nested.isValid !== undefined) {
      return {
        isValid: Boolean(nested.isValid),
        voucherAmount: Number(nested.voucherAmount ?? 0) || 0,
        voucherType: readVoucherType(nested),
      };
    }
  }

  return empty;
};

/**
 * GET /api/vouchersales/validate/{voucherSerial}
 * Tells whether a voucher can be used and its value.
 */
export const validateVoucher = async (
  voucherSerial: string
): Promise<VoucherValidateResponse> => {
  const response = await api.get<unknown>(
    `vouchersales/validate/${encodeURIComponent(voucherSerial)}`
  );

  return readValidateResponse(response.data);
};

/* ------------------------------------------------------------------ */
/* Available for sale                                                  */
/* ------------------------------------------------------------------ */

export interface AvailableVoucher {
  voucherInDetailId: number;
  voucherSerial: string;
  voucherAmount: number;
  /** Voucher type name (e.g. Reward, Wd Voucher); empty when not sent. */
  voucherType: string;
}

export interface AvailableVoucherPagination {
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AvailableVouchersResponse {
  success: boolean;
  message: string;
  data: AvailableVoucher[];
  pagination: AvailableVoucherPagination | null;
}

/**
 * GET /api/vouchersales/available-for-sale
 * Vouchers that are still unused and can be added to a voucher sale.
 */
export const getAvailableVouchers = async (): Promise<AvailableVouchersResponse> => {
  const response = await api.get<{
    success?: boolean;
    message?: string;
    data?: AvailableVoucher[];
    pagination?: AvailableVoucherPagination | null;
  }>("vouchersales/available-for-sale");

  const body = response.data;

  return {
    success: body?.success ?? false,
    message: body?.message ?? "",
    data: Array.isArray(body?.data)
      ? body.data.map((row) => ({
          voucherInDetailId: Number(row.voucherInDetailId ?? 0) || 0,
          voucherSerial: String(row.voucherSerial ?? ""),
          voucherAmount: Number(row.voucherAmount ?? 0) || 0,
          voucherType: readVoucherType(row as unknown as Record<string, unknown>),
        }))
      : [],
    pagination: body?.pagination ?? null,
  };
};

/* ------------------------------------------------------------------ */
/* Save                                                                */
/* ------------------------------------------------------------------ */

export interface VoucherSaleDetailDto {
  voucherInDetailId: number;
  voucherSerial: string;
  voucherAmount: number;
  /** ISO date-time string. */
  expireDate: string;
}

export interface VoucherSaleMasterDto {
  branchId: number;
  counterId: number;
  customerContact: string;
  totalQty: number;
  totalProdPrice: number;
  discountId: number;
  discountPercent: number;
  discountAmt: number;
  adjustmentAmt: number;
  priceAftrDiscount: number;
  vatBfrDiscount: number;
  vatAftrDiscount: number;
  returnAmt: number;
  totalPayableAmt: number;
  totalPaid: number;
  changeAmt: number;
}

export interface VoucherSalePaymentDto {
  channelId: number;
  channelOptionId: number;
  paidAmt: number;
  refNo: string;
}

export interface VoucherSalePayload {
  master: VoucherSaleMasterDto;
  details: VoucherSaleDetailDto[];
  payments: VoucherSalePaymentDto[];
}

export interface VoucherSaleResponse {
  success: boolean;
  message: string;
  data?: unknown;
}

/** POST /api/vouchersales — save the completed voucher sale. */
export const createVoucherSale = async (
  payload: VoucherSalePayload
): Promise<VoucherSaleResponse> => {
  console.log("createVoucherSale payload:", payload); 
  const response = await api.post<VoucherSaleResponse>(
    "vouchersales",
    payload
  );

  return response.data;
};

/* ------------------------------------------------------------------ */
/* Gift Voucher Sale Report                                            */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/gift-voucher-sale. */
export interface GiftVoucherSaleReportRow {
  invoiceNo: string;
  createdTime: string;
  voucherNumber: string;
  voucherAmount: number;
  discountPercent: number;
  discountAmount: number;
  soldAmount: number;
  expireDate: string;
  paymentType: string;
}

export interface GiftVoucherSaleReportResponse {
  success: boolean;
  message: string;
  data: GiftVoucherSaleReportRow[];
  totalCount: number;
}

interface RawGiftVoucherSaleReportResponse {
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

const mapGiftVoucherSaleReportRow = (
  row: Record<string, unknown>
): GiftVoucherSaleReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  const money = (value: unknown): number => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  return {
    invoiceNo: text(row.invoiceNo),
    createdTime: text(row.createdTime),
    voucherNumber: text(row.voucherNumber ?? row.voucherSerial),
    voucherAmount: money(row.voucherAmount),
    discountPercent: money(row.discountPercent),
    discountAmount: money(row.discountAmount ?? row.discountAmt),
    soldAmount: money(row.soldAmount),
    expireDate: text(row.expireDate),
    paymentType: text(row.paymentType),
  };
};

/**
 * GET /api/reports/gift-voucher-sale
 *
 * Gift vouchers sold between two dates (inclusive).
 */
export const getGiftVoucherSaleReport = async (
  startDate: string,
  endDate: string
): Promise<GiftVoucherSaleReportResponse> => {
  const response = await api.get<RawGiftVoucherSaleReportResponse>(
    "reports/gift-voucher-sale",
    { params: { startDate, endDate } }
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
    data: rows.map(mapGiftVoucherSaleReportRow),
    totalCount:
      raw && !Array.isArray(raw)
        ? Number(raw.totalCount ?? rows.length)
        : rows.length,
  };
};
