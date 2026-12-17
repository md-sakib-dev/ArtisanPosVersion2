import api from "./axios";

/* ------------------------------------------------------------------ */
/* Shared response shape                                               */
/* ------------------------------------------------------------------ */

export interface TempSalesItemDto {
  productId: number;
  barcode: string;
  qty: number;
  customerContact: string;
  createdBy: number;
  createdAt: string;
  shortName: string;
  fullName: string;
  salesPrice: number;
  vatPercent: number;
  vatCategoryId: number;
  discountPercent: number;
  /** False when the product may not take an invoice-level discount. */
  allowInvoiceDiscount?: boolean;
}
export interface TempSalesInfoGetResponse {
  success: boolean;
  message: string;
  data?: TempSalesItemDto[];
}

/*
 * The temp-sales endpoint has been seen returning several shapes:
 *   - TempSalesItemDto[]                                  (bare array)
 *   - { success, message, data: TempSalesItemDto[] }
 *   - { success, message, data: { items: TempSalesItemDto[] } }  (paged)
 * Normalize to always expose a flat TempSalesItemDto[] in data.
 */
interface RawTempSalesResponse {
  success?: boolean;
  message?: string;
  data?: TempSalesItemDto[] | { items?: TempSalesItemDto[] } | null;
}

/* allowInvoiceDiscount arrives as a real boolean, sometimes as its text. */
const readAllowInvoiceDiscount = (
  row: Record<string, unknown>
): boolean | undefined => {
  const raw = row.allowInvoiceDiscount;

  if (raw === undefined || raw === null) {
    return undefined;
  }

  if (typeof raw === "boolean") {
    return raw;
  }

  return String(raw).toLowerCase() === "true";
};

/** Map one raw row to TempSalesItemDto (tolerant of field drift). */
const mapTempSalesItem = (
  row: Record<string, unknown>
): TempSalesItemDto => ({
  productId: Number(row.productId ?? row.id ?? 0),
  barcode: String(row.barcode ?? ""),
  qty: Number(row.qty ?? row.quantity ?? 0),
  customerContact: String(row.customerContact ?? ""),
  createdBy: Number(row.createdBy ?? 0),
  createdAt: String(row.createdAt ?? ""),
  shortName: String(row.shortName ?? ""),
  fullName: String(row.fullName ?? row.productName ?? ""),
  salesPrice: Number(row.salesPrice ?? row.unitPrice ?? 0),
  vatPercent: Number(row.vatPercent ?? row.vat ?? 0),
  vatCategoryId: Number(row.vatCategoryId ?? row.vatCategooryId ?? 0),
  discountPercent: Number(
    row.discountPercent ?? row.discPercent ?? row.disc ?? 0
  ),
  allowInvoiceDiscount: readAllowInvoiceDiscount(row),
});

/** Normalize the temp-sales endpoint shapes (bare array / wrapper / paged). */
const normalizeTempSales = (body: unknown): TempSalesInfoGetResponse => {
  let rows: unknown[] = [];
  let success = true;
  let message = "";

  if (Array.isArray(body)) {
    rows = body;
  } else if (body && typeof body === "object") {
    const wrapper = body as RawTempSalesResponse;
    success = wrapper.success ?? true;
    message = wrapper.message ?? "";

    const raw = wrapper.data;
    if (Array.isArray(raw)) {
      rows = raw;
    } else if (raw && typeof raw === "object" && Array.isArray(raw.items)) {
      rows = raw.items;
    }
  }

  return {
    success,
    message,
    data: rows.map((row) => mapTempSalesItem(row as Record<string, unknown>)),
  };
};

/** GET temp sales info on page load for a specific branch and counter. */
export const getTempSalesInfo = async (
  branchId: number,
  counterId: number
): Promise<TempSalesInfoGetResponse> => {
  const response = await api.get<unknown>(
    `RegularSales/temp-sales-info/${branchId}/${counterId}`
  );

  console.log("getTempSalesInfo response:", response.data);

  return normalizeTempSales(response.data);
};
export interface RegularSaleResponse {
  success: boolean;
  message: string;
  data?: unknown;
  pagination?: unknown;
}

/* ------------------------------------------------------------------ */
/* POST /api/RegularSales/temp-sales-info                              */
/*                                                                     */
/* Fired every time a product is added to the sale table, so the       */
/* backend can keep a server-side (temp) copy of the running sale.     */
/* ------------------------------------------------------------------ */

export interface TempSalesInfoDto {
  branchId: number;
  counterId: number;
  /** Login username of the cashier running the sale. */
  userName: string;
  productId: number;
  barcode: string;
  qty: number;
  customerContact: string;
}

/** POST /api/RegularSales/temp-sales-info — sync one added line. */
export const postTempSalesInfo = async (
  dto: TempSalesInfoDto
): Promise<RegularSaleResponse> => {
  const response = await api.post<RegularSaleResponse>(
    "RegularSales/temp-sales-info",
    dto
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* DELETE /api/RegularSales/temp-sales-info/{branchId}/{counterId}/    */
/*        {barcode}                                                    */
/*                                                                     */
/* Drops one line from the server-side copy of the running sale, fired */
/* when the cashier removes that product from the sale table.          */
/* ------------------------------------------------------------------ */

/** DELETE /api/RegularSales/temp-sales-info/{branchId}/{counterId}/{barcode}. */
export const deleteTempSalesInfo = async (
  branchId: number,
  counterId: number,
  barcode: string
): Promise<RegularSaleResponse> => {
  const response = await api.delete<RegularSaleResponse>(
    `RegularSales/temp-sales-info/${branchId}/${counterId}/${encodeURIComponent(
      barcode
    )}`
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* POST /api/RegularSales — final save                                 */
/* ------------------------------------------------------------------ */

export interface RegularSaleMasterDto {
  branchId: number;
  counterId: number;
  /** Login username of the cashier running the sale. */
  userName: string;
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
  changeType: string;
  changeRefNo: string;
  /**
   * Return request number of the exchange credited on the sale. Always sent —
   * the API rejects the POST when it is missing, so it is "" without one.
   */
  returnRequestNo: string;
  /**
   * Reference number of the slip / voucher redeemed on the sale. Always sent —
   * "" when no redeem was taken.
   */
  redeemReferenceNo: string;
}

export interface RegularSaleDetailDto {
  productId: number;
  barcode: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  discountPercent: number;
  discountAmt: number;
  unitPriceAftrDiscount: number;
  totalPriceAftrDiscount: number;
  unitVAT: number;
  unitVATAftrDiscount: number;
  vatPercent: number;
  vatCategoryId: number;
  isIncludingVAT: boolean;
}

export interface RegularSalePaymentDto {
  channelId: number;
  channelOptionId: number;
  paidAmt: number;
  /** Reference number of the payment (slip / voucher / card reference). */
  referenceNo: string;
  /** Voucher and slip payments only: the redeem request id. 0 otherwise. */
  referenceId: number;
}

export interface RegularSalePayload {
  master: RegularSaleMasterDto;
  details: RegularSaleDetailDto[];
  payments: RegularSalePaymentDto[];
}

/** POST /api/RegularSales — save the completed sale. */
export const createRegularSale = async (
  payload: RegularSalePayload
): Promise<RegularSaleResponse> => {
  console.log("Creating regular sale with payload:", payload);
  const response = await api.post<RegularSaleResponse>(
    "RegularSales",
    payload
  );
  return response.data;
};

export interface PausedSaleMasterDto {
  invoiceType: string;
  branchId: number;
  counterId: number;
  CustomerContact: string;
}
export interface PausedSaleDetailDto {
  productId: number;
  barcode: string;
  qty: number;
  
}
export interface PausedSalePayload {
  master: PausedSaleMasterDto;
  details: PausedSaleDetailDto[];
}

/** POST /api/RegularSales/pause-sale — save the paused sale. */
export const createPausedSale = async (
  payload: PausedSalePayload
): Promise<RegularSaleResponse> => {
  console.log("Creating paused sale with payload:", payload);
  const response = await api.post<RegularSaleResponse>(
    "RegularSales/paused-invoice",
    payload
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* GET /api/RegularSales/paused-invoice — list paused invoices         */
/*                                                                     */
/* Powers the Resume modal. Each row carries the invoice number, the   */
/* time it was paused and the customer contact so a cashier can pick   */
/* the right invoice to load back into the till.                       */
/* ------------------------------------------------------------------ */

export interface PausedInvoiceListItemDto {
  invoiceNo: string;
  /** ISO date-time the invoice was paused. */
  createdAt: string;
  customerContact: string;
}

export interface PausedInvoicePaginationDto {
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PausedInvoiceListResponse {
  success: boolean;
  message: string;
  data: PausedInvoiceListItemDto[];
  pagination?: PausedInvoicePaginationDto;
}

/* Map one raw list row to PausedInvoiceListItemDto (tolerant of drift). */
const mapPausedInvoiceListItem = (
  row: Record<string, unknown>
): PausedInvoiceListItemDto => ({
  invoiceNo: String(
    row.invoiceNo ?? row.invoiceNumber ?? row.invoiceId ?? ""
  ),
  createdAt: String(row.createdAt ?? row.createdDate ?? row.invoiceDate ?? ""),
  customerContact: String(
    row.customerContact ?? row.customerPhone ?? row.mobileNumber ?? ""
  ),
});

/* Normalize bare-array / wrapper / paged shapes into one response. */
const normalizePausedInvoiceList = (
  body: unknown
): PausedInvoiceListResponse => {
  let rows: unknown[] = [];
  let success = true;
  let message = "";
  let pagination: PausedInvoicePaginationDto | undefined;

  if (Array.isArray(body)) {
    rows = body;
  } else if (body && typeof body === "object") {
    const wrapper = body as {
      success?: boolean;
      message?: string;
      data?: unknown;
      pagination?: unknown;
    };
    success = wrapper.success ?? true;
    message = wrapper.message ?? "";

    const raw = wrapper.data;
    if (Array.isArray(raw)) {
      rows = raw;
    } else if (
      raw &&
      typeof raw === "object" &&
      Array.isArray((raw as { items?: unknown[] }).items)
    ) {
      rows = (raw as { items: unknown[] }).items;
    }

    if (wrapper.pagination && typeof wrapper.pagination === "object") {
      const p = wrapper.pagination as Record<string, unknown>;
      pagination = {
        totalCount: Number(p.totalCount ?? rows.length),
        pageNumber: Number(p.pageNumber ?? 1),
        pageSize: Number(p.pageSize ?? rows.length),
        totalPages: Number(p.totalPages ?? 1),
        hasNextPage: Boolean(p.hasNextPage ?? false),
        hasPreviousPage: Boolean(p.hasPreviousPage ?? false),
      };
    }
  }

  return {
    success,
    message,
    data: rows.map((row) =>
      mapPausedInvoiceListItem(row as Record<string, unknown>)
    ),
    pagination,
  };
};

/** GET /api/RegularSales/paused-invoice — list every paused invoice. */
export const getPausedInvoices = async (): Promise<PausedInvoiceListResponse> => {
  const response = await api.get<unknown>("RegularSales/paused-invoice");
  return normalizePausedInvoiceList(response.data);
};

/* ------------------------------------------------------------------ */
/* GET /api/RegularSales/paused-invoice/{invoiceNo} — load one         */
/*                                                                     */
/* Returns the saved lines of a paused invoice so the Resume modal can  */
/* drop them straight back into the sale table.                        */
/* ------------------------------------------------------------------ */

export interface PausedInvoiceDetailDto {
  detailId: number;
  invoiceId: number;
  productId: number;
  barcode: string;
  qty: number;
  shortName: string;
  fullName: string;
    salesPrice: number;
  vatPercent: number;
  vatCategoryId: number;
  discountPercent: number;
  /** False when the product may not take an invoice-level discount. */
  allowInvoiceDiscount?: boolean;
}


export interface PausedInvoiceDetailResponse {
  success: boolean;
  message: string;
  data: PausedInvoiceDetailDto[];
  pagination?: PausedInvoicePaginationDto;
}

/* Map one raw detail line to PausedInvoiceDetailDto. */
const mapPausedInvoiceDetail = (
  row: Record<string, unknown>
): PausedInvoiceDetailDto => ({
  detailId: Number(row.detailId ?? 0),
  invoiceId: Number(row.invoiceId ?? 0),
  productId: Number(row.productId ?? row.id ?? 0),
  barcode: String(row.barcode ?? ""),
  qty: Number(row.qty ?? row.quantity ?? 0),
  shortName: String(row.shortName ?? ""),
  fullName: String(row.fullName ?? row.productName ?? ""),
  salesPrice: Number(row.salesPrice ?? row.unitPrice ?? 0),
  vatPercent: Number(row.vatPercent ?? row.vat ?? 0),
  vatCategoryId: Number(row.vatCategoryId ?? row.vatCategooryId ?? 0), 
  discountPercent: Number(
    row.discountPercent ?? row.discPercent ?? row.disc ?? 0
  ),
  allowInvoiceDiscount: readAllowInvoiceDiscount(row),
});

/* Normalize bare-array / wrapper shapes into one response. */
const normalizePausedInvoiceDetails = (
  body: unknown
): PausedInvoiceDetailResponse => {
  let rows: unknown[] = [];
  let success = true;
  let message = "";

  if (Array.isArray(body)) {
    rows = body;
  } else if (body && typeof body === "object") {
    const wrapper = body as { success?: boolean; message?: string; data?: unknown };
    success = wrapper.success ?? true;
    message = wrapper.message ?? "";

    const raw = wrapper.data;
    if (Array.isArray(raw)) {
      rows = raw;
    } else if (raw && typeof raw === "object") {
      const items = (raw as { items?: unknown[] }).items;
      if (Array.isArray(items)) {
        rows = items;
      }
    }
  }

  return {
    success,
    message,
    data: rows.map((row) =>
      mapPausedInvoiceDetail(row as Record<string, unknown>)
    ),
  };
};

/** GET /api/RegularSales/paused-invoice/{invoiceNo} — load a paused sale. */
export const getPausedInvoiceDetails = async (
  invoiceNo: string
): Promise<PausedInvoiceDetailResponse> => {
  const response = await api.get<unknown>(
    `RegularSales/paused-invoice/${encodeURIComponent(invoiceNo)}`
  );
  return normalizePausedInvoiceDetails(response.data);
};

/* ------------------------------------------------------------------ */
/* RegularSales/discount — SMS code that unlocks a customer discount    */
/* ------------------------------------------------------------------ */

export interface DiscountCodeResponse {
  success: boolean;
  message: string;
  /** true once the code was sent / accepted. */
  data: boolean | null;
  pagination: unknown;
}

/** POST /api/RegularSales/discount/send-code — body: { mobileNumber }. */
export const sendDiscountCode = async (
  mobileNumber: string
): Promise<DiscountCodeResponse> => {
  const response = await api.post<DiscountCodeResponse>(
    "RegularSales/discount/send-code",
    { mobileNumber }
  );
  return response.data;
};

/** POST /api/RegularSales/discount/verify-code — body: { mobileNumber, verificationCode }. */
export const verifyDiscountCode = async (
  mobileNumber: string,
  verificationCode: string
): Promise<DiscountCodeResponse> => {
  const response = await api.post<DiscountCodeResponse>(
    "RegularSales/discount/verify-code",
    { mobileNumber, verificationCode }
  );
  return response.data;
};

/** Both endpoints answer with `data: true` when the step succeeded. */
export const isDiscountCodeAccepted = (
  response: DiscountCodeResponse | null | undefined
): boolean => response?.success !== false && response?.data === true;

/* ------------------------------------------------------------------ */
/* GET /api/RegularSales/reprint-invoice/{counterNo} — reprint a sale  */
/*                                                                     */
/* Returns the whole saved invoice (master, lines and payments) so the  */
/* Sale screen can print it again — either as the original bill or in   */
/* the gift format. Money values may arrive as strings.                */
/* ------------------------------------------------------------------ */

export interface ReprintInvoiceMasterDto {
  invoiceType: string;
  invoiceNo: string;
  branchName: string;
  customerContact: string;
  invoiceDate: string;
  totalQty: number;
  totalProdPrice: number;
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
  changeType: string;
  changeRefNo: string;
  createdBy: number;
  createdAt: string;
}

export interface ReprintInvoiceDetailDto {
  productId: number;
  shortName: string;
  fullName: string;
  barcode: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  discountPercent: number;
  discountAmt: number;
  unitPriceAftrDiscount: number;
  totalPriceAftrDiscount: number;
  unitVAT: number;
  unitVATAftrDiscount: number;
  vatPercent: number;
}

export interface ReprintInvoicePaymentDto {
  channelId: number;
  channelOptionId: number;
  channelName: string;
  channelOptionName: string;
  paidAmt: number;
  refNo: string;
}

export interface ReprintInvoiceData {
  master: ReprintInvoiceMasterDto;
  details: ReprintInvoiceDetailDto[];
  payments: ReprintInvoicePaymentDto[];
}

export interface ReprintInvoiceResponse {
  success: boolean;
  message: string;
  data: ReprintInvoiceData | null;
}

const reprintNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const reprintText = (value: unknown): string =>
  value === undefined || value === null ? "" : String(value);

const mapReprintMaster = (
  row: Record<string, unknown>
): ReprintInvoiceMasterDto => ({
  invoiceType: reprintText(row.invoiceType),
  invoiceNo: reprintText(row.invoiceNo),
  branchName: reprintText(row.branchName),
  customerContact: reprintText(row.customerContact),
  invoiceDate: reprintText(row.invoiceDate),
  totalQty: reprintNumber(row.totalQty),
  totalProdPrice: reprintNumber(row.totalProdPrice),
  discountPercent: reprintNumber(row.discountPercent),
  discountAmt: reprintNumber(row.discountAmt),
  adjustmentAmt: reprintNumber(row.adjustmentAmt),
  priceAftrDiscount: reprintNumber(row.priceAftrDiscount),
  vatBfrDiscount: reprintNumber(row.vatBfrDiscount),
  vatAftrDiscount: reprintNumber(row.vatAftrDiscount),
  returnAmt: reprintNumber(row.returnAmt),
  totalPayableAmt: reprintNumber(row.totalPayableAmt),
  totalPaid: reprintNumber(row.totalPaid),
  changeAmt: reprintNumber(row.changeAmt),
  changeType: reprintText(row.changeType),
  changeRefNo: reprintText(row.changeRefNo),
  createdBy: reprintNumber(row.createdBy),
  createdAt: reprintText(row.createdAt),
});

const mapReprintDetail = (
  row: Record<string, unknown>
): ReprintInvoiceDetailDto => ({
  productId: reprintNumber(row.productId),
  shortName: reprintText(row.shortName),
  fullName: reprintText(row.fullName),
  barcode: reprintText(row.barcode),
  qty: reprintNumber(row.qty),
  unitPrice: reprintNumber(row.unitPrice),
  totalPrice: reprintNumber(row.totalPrice),
  discountPercent: reprintNumber(row.discountPercent),
  discountAmt: reprintNumber(row.discountAmt),
  unitPriceAftrDiscount: reprintNumber(row.unitPriceAftrDiscount),
  totalPriceAftrDiscount: reprintNumber(row.totalPriceAftrDiscount),
  unitVAT: reprintNumber(row.unitVAT),
  unitVATAftrDiscount: reprintNumber(row.unitVATAftrDiscount),
  vatPercent: reprintNumber(row.vatPercent),
});

const mapReprintPayment = (
  row: Record<string, unknown>
): ReprintInvoicePaymentDto => ({
  channelId: reprintNumber(row.channelId),
  channelOptionId: reprintNumber(row.channelOptionId),
  channelName: reprintText(row.channelName),
  channelOptionName: reprintText(row.channelOptionName),
  paidAmt: reprintNumber(row.paidAmt),
  refNo: reprintText(row.refNo),
});

/* Accepts both { success, message, data: {...} } and a bare { master, ... }. */
const normalizeReprintInvoice = (body: unknown): ReprintInvoiceResponse => {
  if (!body || typeof body !== "object") {
    return {
      success: false,
      message: "Invoice details could not be read.",
      data: null,
    };
  }

  const wrapper = body as {
    success?: boolean;
    message?: string;
    data?: unknown;
  };

  const payload =
    wrapper.data && typeof wrapper.data === "object"
      ? (wrapper.data as Record<string, unknown>)
      : (body as Record<string, unknown>);

  const master = payload.master;

  if (!master || typeof master !== "object") {
    return {
      success: false,
      message: wrapper.message || "Invoice details could not be read.",
      data: null,
    };
  }

  return {
    success: wrapper.success ?? true,
    message: wrapper.message ?? "",
    data: {
      master: mapReprintMaster(master as Record<string, unknown>),
      details: Array.isArray(payload.details)
        ? payload.details.map((row) =>
            mapReprintDetail(row as Record<string, unknown>)
          )
        : [],
      payments: Array.isArray(payload.payments)
        ? payload.payments.map((row) =>
            mapReprintPayment(row as Record<string, unknown>)
          )
        : [],
    },
  };
};

/** GET /api/RegularSales/reprint-invoice/{counterNo} — invoice for a reprint. */
export const getReprintInvoice = async (
  counterNo: string | number
): Promise<ReprintInvoiceResponse> => {
  const response = await api.get<unknown>(
    `RegularSales/reprint-invoice/${encodeURIComponent(String(counterNo))}`
  );
  return normalizeReprintInvoice(response.data);
};

/* ------------------------------------------------------------------ */
/* GET /api/RegularSales/reprint-slip/{counterNo} — reprint a slip     */
/*                                                                     */
/* Returns the refund credit slip issued against the counter's last     */
/* sale, so the Ref Slip button can print that slip on its own.         */
/* ------------------------------------------------------------------ */

export interface ReprintSlipDto {
  invoiceNo: string;
  customerContact: string;
  customerName: string;
  changeAmt: number;
  changeType: string;
  changeRefNo: string;
  /** ISO date-time the slip was created. */
  createdAt: string;
}

export interface ReprintSlipResponse {
  success: boolean;
  message: string;
  data: ReprintSlipDto | null;
}

const mapReprintSlip = (row: Record<string, unknown>): ReprintSlipDto => ({
  invoiceNo: reprintText(row.invoiceNo),
  customerContact: reprintText(row.customerContact),
  customerName: reprintText(row.customerName),
  changeAmt: reprintNumber(row.changeAmt),
  changeType: reprintText(row.changeType),
  changeRefNo: reprintText(row.changeRefNo ?? row.changeRefNo_ ?? row.refNo),
  createdAt: reprintText(row.createdAt),
});

/* Accepts both { success, message, data: {...} } and a bare slip object. */
const normalizeReprintSlip = (body: unknown): ReprintSlipResponse => {
  if (!body || typeof body !== "object") {
    return {
      success: false,
      message: "Slip details could not be read.",
      data: null,
    };
  }

  const wrapper = body as {
    success?: boolean;
    message?: string;
    data?: unknown;
  };

  const payload =
    wrapper.data && typeof wrapper.data === "object"
      ? (wrapper.data as Record<string, unknown>)
      : (body as Record<string, unknown>);

  if (Object.keys(payload).length === 0) {
    return {
      success: false,
      message: wrapper.message || "No credit slip found to reprint.",
      data: null,
    };
  }

  return {
    success: wrapper.success ?? true,
    message: wrapper.message ?? "",
    data: mapReprintSlip(payload),
  };
};

/** GET /api/RegularSales/reprint-slip/{counterNo} — slip for a reprint. */
export const getReprintSlip = async (
  counterNo: string | number
): Promise<ReprintSlipResponse> => {
  const response = await api.get<unknown>(
    `RegularSales/reprint-slip/${encodeURIComponent(String(counterNo))}`
  );
  return normalizeReprintSlip(response.data);
};

/* ------------------------------------------------------------------ */
/* Today's Sales Report                                                */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/todays-sales. */
export interface TodaysSalesReportRow {
  invoiceNo: string;
  totalProductPrice: number;
  discountAmount: number;
  adjustmentAmount: number;
  amountIncludingVat: number;
  vatAmount: number;
  payableAmount: number;
  paymentMode: string;
}

export interface TodaysSalesReportResponse {
  success: boolean;
  message: string;
  data: TodaysSalesReportRow[];
  totalCount: number;
}

interface RawTodaysSalesReportResponse {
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

const mapTodaysSalesReportRow = (
  row: Record<string, unknown>
): TodaysSalesReportRow => ({
  invoiceNo: reprintText(row.invoiceNo),
  totalProductPrice: reprintNumber(row.totalProductPrice),
  discountAmount: reprintNumber(row.discountAmount),
  adjustmentAmount: reprintNumber(row.adjustmentAmount),
  amountIncludingVat: reprintNumber(row.amountIncludingVat),
  vatAmount: reprintNumber(row.vatAmount),
  payableAmount: reprintNumber(row.payableAmount),
  paymentMode: reprintText(row.paymentMode),
});

/**
 * GET /api/reports/todays-sales
 *
 * Every invoice raised today, one row per invoice. Not date filtered;
 * the list is paged server-side, so a wide page is requested to show
 * the whole day in one grid.
 */
export const getTodaysSalesReport =
  async (): Promise<TodaysSalesReportResponse> => {
    const response = await api.get<RawTodaysSalesReportResponse>(
      "reports/todays-sales"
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
      data: rows.map(mapTodaysSalesReportRow),
      totalCount:
        raw && !Array.isArray(raw)
          ? Number(raw.totalCount ?? rows.length)
          : rows.length,
    };
  };

  /* ------------------------------------------------------------------ */
  /* Today's Exchange Report                                             */
  /* ------------------------------------------------------------------ */

  export interface TodaysExchangeReportResponse {
    success: boolean;
    message: string;
    /** Total value exchanged today. 0 when the API sends nothing. */
    exchangeAmount: number;
  }

  /** Read the exchange amount from a number or an object of possible keys. */
  const readExchangeAmount = (value: unknown): number | null => {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : null;
    }

    if (value && typeof value === "object") {
      const row = value as Record<string, unknown>;

      for (const key of [
        "exchangeAmount",
        "totalExchangeAmount",
        "exchangeAmt",
        "totalExchangeAmt",
        "amount",
        "totalAmount",
        "total",
      ]) {
        const parsed = readExchangeAmount(row[key]);
        if (parsed !== null) return parsed;
      }
    }

    return null;
  };

  /**
   * GET /api/reports/todays-exchange
   *
   * Today's exchange total. The endpoint answers with a single amount,
   * either as `data: <number>` or `data: { exchangeAmount: <number> }`.
   */
  export const getTodaysExchangeReport =
    async (): Promise<TodaysExchangeReportResponse> => {
      const response = await api.get<unknown>("reports/todays-exchange");

      const body = response.data;

      if (!body || typeof body !== "object") {
        return {
          success: false,
          message: "Today's exchange could not be read.",
          exchangeAmount: 0,
        };
      }

      const wrapper = body as {
        success?: boolean;
        message?: string;
        data?: unknown;
      };

      return {
        success: wrapper.success ?? true,
        message: wrapper.message ?? "",
        exchangeAmount: readExchangeAmount(wrapper.data) ?? 0,
      };
    };

  /* ------------------------------------------------------------------ */
  /* Today's Refund Report                                               */
  /* ------------------------------------------------------------------ */

  /** One row of GET /api/reports/todays-refund. */
  export interface TodaysRefundReportRow {
    refundType: string;
    refundAmount: number;
  }

  export interface TodaysRefundReportResponse {
    success: boolean;
    message: string;
    data: TodaysRefundReportRow[];
    totalCount: number;
  }

  /** Map one raw refund row (tolerant of field drift). */
  const mapTodaysRefundRow = (
    row: Record<string, unknown>
  ): TodaysRefundReportRow => ({
    refundType: reprintText(
      row.refundType ??
        row.refundTypeName ??
        row.type ??
        row.paymentMode ??
        row.refundMode
    ),
    refundAmount:
      readExchangeAmount(
        row.refundAmount ??
          row.totalRefundAmount ??
          row.refundAmt ??
          row.totalRefundAmt ??
          row.amount
      ) ?? 0,
  });

  /**
   * GET /api/reports/todays-refund
   *
   * Today's refunds by refund type. The endpoint may answer with a list
   * (`data.items` or a bare array) or with a single `{ refundType,
   * refundAmount }` object; both are normalized to a row list.
   */
  export const getTodaysRefundReport =
    async (): Promise<TodaysRefundReportResponse> => {
      const response = await api.get<unknown>("reports/todays-refund");

      const body = response.data;

      if (!body || typeof body !== "object") {
        return {
          success: false,
          message: "Today's refund could not be read.",
          data: [],
          totalCount: 0,
        };
      }

      const wrapper = body as {
        success?: boolean;
        message?: string;
        data?: unknown;
      };

      const raw = wrapper.data;

      let items: Record<string, unknown>[] = [];

      if (Array.isArray(raw)) {
        items = raw as Record<string, unknown>[];
      } else if (
        raw &&
        typeof raw === "object" &&
        Array.isArray((raw as { items?: unknown[] }).items)
      ) {
        items = (raw as { items: Record<string, unknown>[] }).items;
      } else if (raw && typeof raw === "object") {
        items = [raw as Record<string, unknown>];
      }

      const data = items.map(mapTodaysRefundRow);

      return {
        success: wrapper.success ?? true,
        message: wrapper.message ?? "",
        data,
        totalCount:
          raw &&
          !Array.isArray(raw) &&
          typeof (raw as { totalCount?: unknown }).totalCount === "number"
            ? Number((raw as { totalCount: number }).totalCount)
            : data.length,
      };
    };

  /* ------------------------------------------------------------------ */
  /* Today's Cash Sale Report                                            */
  /* ------------------------------------------------------------------ */

  /** One row of GET /api/reports/todays-cash-sale. */
  export interface TodaysCashSaleReportRow {
    invoiceNo: string;
    cashReceived: number;
    cashRefund: number;
  }

  export interface TodaysCashSaleReportResponse {
    success: boolean;
    message: string;
    data: TodaysCashSaleReportRow[];
    totalCount: number;
  }

  interface RawTodaysCashSaleReportResponse {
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

  const mapTodaysCashSaleRow = (
    row: Record<string, unknown>
  ): TodaysCashSaleReportRow => ({
    invoiceNo: reprintText(row.invoiceNo),
    cashReceived: readExchangeAmount(row.cashReceived) ?? 0,
    cashRefund: readExchangeAmount(row.cashRefund) ?? 0,
  });

  /**
   * GET /api/reports/todays-cash-sale
   *
   * Cash taken and refunded per invoice today. Not date filtered; the
   * list is paged server-side, so a wide page is requested to show the
   * whole day in one grid.
   */
  export const getTodaysCashSaleReport =
    async (): Promise<TodaysCashSaleReportResponse> => {
      const response = await api.get<RawTodaysCashSaleReportResponse>(
        "reports/todays-cash-sale"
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
        data: rows.map(mapTodaysCashSaleRow),
        totalCount:
          raw && !Array.isArray(raw)
            ? Number(raw.totalCount ?? rows.length)
            : rows.length,
      };
    };

  /* ------------------------------------------------------------------ */
  /* Today's Credit Slip Sale Report                                     */
  /* ------------------------------------------------------------------ */

  /** One row of GET /api/reports/todays-credit-slip-sale. */
  export interface TodaysCreditSlipReportRow {
    invoiceNo: string;
    creditSlipAmount: number;
    creditSlipNo: string;
  }

  export interface TodaysCreditSlipReportResponse {
    success: boolean;
    message: string;
    data: TodaysCreditSlipReportRow[];
    totalCount: number;
  }

  interface RawTodaysCreditSlipReportResponse {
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

  const mapTodaysCreditSlipRow = (
    row: Record<string, unknown>
  ): TodaysCreditSlipReportRow => ({
    invoiceNo: reprintText(row.invoiceNo),
    creditSlipAmount:
      readExchangeAmount(row.creditSlipAmount ?? row.amount) ?? 0,
    creditSlipNo: reprintText(row.creditSlipNo),
  });

  /**
   * GET /api/reports/todays-credit-slip-sale
   *
   * Credit slip lines taken today. An invoice can appear more than once
   * when it was paid with several slips, so rows are kept untouched and
   * only the footer aggregates them.
   */
  export const getTodaysCreditSlipReport =
    async (): Promise<TodaysCreditSlipReportResponse> => {
      const response = await api.get<RawTodaysCreditSlipReportResponse>(
        "reports/todays-credit-slip-sale"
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
        data: rows.map(mapTodaysCreditSlipRow),
        totalCount:
          raw && !Array.isArray(raw)
            ? Number(raw.totalCount ?? rows.length)
            : rows.length,
      };
    };

  /* ------------------------------------------------------------------ */
  /* Today's Mobile Payment Report                                       */
  /* ------------------------------------------------------------------ */

  /** One row of GET /api/reports/todays-mobile-sale. */
  export interface TodaysMobilePaymentReportRow {
    invoiceNo: string;
    mobilePaymentAmount: number;
    mobilePaymentType: string;
    mobileNo: string;
  }

  export interface TodaysMobilePaymentReportResponse {
    success: boolean;
    message: string;
    data: TodaysMobilePaymentReportRow[];
    totalCount: number;
  }

  interface RawTodaysMobilePaymentReportResponse {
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

  const mapTodaysMobilePaymentRow = (
    row: Record<string, unknown>
  ): TodaysMobilePaymentReportRow => ({
    invoiceNo: reprintText(row.invoiceNo),
    mobilePaymentAmount:
      readExchangeAmount(row.mobilePaymentAmount ?? row.amount) ?? 0,
    mobilePaymentType: reprintText(
      row.mobilePaymentType ?? row.paymentType ?? row.mobilePaymentMode
    ),
    mobileNo: reprintText(row.mobileNo ?? row.mobileNumber),
  });

  /**
   * GET /api/reports/todays-mobile-sale
   *
   * Mobile payments taken today. An invoice can appear once per mobile
   * payment line, so rows are kept untouched and only the footer
   * aggregates them.
   */
  export const getTodaysMobilePaymentReport =
    async (): Promise<TodaysMobilePaymentReportResponse> => {
      const response = await api.get<RawTodaysMobilePaymentReportResponse>(
        "reports/todays-mobile-sale"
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
        data: rows.map(mapTodaysMobilePaymentRow),
        totalCount:
          raw && !Array.isArray(raw)
            ? Number(raw.totalCount ?? rows.length)
            : rows.length,
      };
    };

  /* ------------------------------------------------------------------ */
  /* Today's Card Sale Report                                            */
  /* ------------------------------------------------------------------ */

  /** One row of GET /api/reports/todays-card-sale. */
  export interface TodaysCardSaleReportRow {
    invoiceNo: string;
    cardPaymentAmount: number;
    cardType: string;
    posMachine: string;
    cardNo: string;
  }

  export interface TodaysCardSaleReportResponse {
    success: boolean;
    message: string;
    data: TodaysCardSaleReportRow[];
    totalCount: number;
  }

  interface RawTodaysCardSaleReportResponse {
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

  const mapTodaysCardSaleRow = (
    row: Record<string, unknown>
  ): TodaysCardSaleReportRow => ({
    invoiceNo: reprintText(row.invoiceNo),
    cardPaymentAmount:
      readExchangeAmount(row.cardPaymentAmount ?? row.amount) ?? 0,
    cardType: reprintText(row.cardType ?? row.cardTypeName),
    posMachine: reprintText(row.posMachine ?? row.posMachineName),
    cardNo: reprintText(row.cardNo ?? row.cardNumber),
  });

  /**
   * GET /api/reports/todays-card-sale
   *
   * Card payments taken today. An invoice can appear once per card
   * payment line, so rows are kept untouched and only the footer
   * aggregates them.
   */
  export const getTodaysCardSaleReport =
    async (): Promise<TodaysCardSaleReportResponse> => {
      const response = await api.get<RawTodaysCardSaleReportResponse>(
        "reports/todays-card-sale"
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
        data: rows.map(mapTodaysCardSaleRow),
        totalCount:
          raw && !Array.isArray(raw)
            ? Number(raw.totalCount ?? rows.length)
            : rows.length,
      };
    };

  /* ------------------------------------------------------------------ */
  /* Monthly Sales Report                                                */
  /* ------------------------------------------------------------------ */

  /** One row of GET /api/reports/monthly-sales. */
  export interface MonthlySalesReportRow {
    invoiceNo: string;
    invoiceTime: string;
    totalProductPrice: number;
    discountAmount: number;
    adjustmentAmount: number;
    amountIncludingVat: number;
    vatAmount: number;
    payableAmount: number;
    paymentMode: string;
  }

  export interface MonthlySalesReportResponse {
    success: boolean;
    message: string;
    data: MonthlySalesReportRow[];
    totalCount: number;
  }

  interface RawMonthlySalesReportResponse {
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

  const mapMonthlySalesReportRow = (
    row: Record<string, unknown>
  ): MonthlySalesReportRow => ({
    invoiceNo: reprintText(row.invoiceNo),
    invoiceTime: reprintText(row.invoiceTime ?? row.saleTime ?? row.createdTime),
    totalProductPrice: reprintNumber(row.totalProductPrice),
    discountAmount: reprintNumber(row.discountAmount),
    adjustmentAmount: reprintNumber(row.adjustmentAmount),
    amountIncludingVat: reprintNumber(row.amountIncludingVat),
    vatAmount: reprintNumber(row.vatAmount),
    payableAmount: reprintNumber(row.payableAmount),
    paymentMode: reprintText(row.paymentMode),
  });

  /**
   * GET /api/reports/monthly-sales
   *
   * Sales invoices between two dates (inclusive).
   */
  export const getMonthlySalesReport = async (
    startDate: string,
    endDate: string
  ): Promise<MonthlySalesReportResponse> => {
    const response = await api.get<RawMonthlySalesReportResponse>(
      "reports/monthly-sales",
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
      data: rows.map(mapMonthlySalesReportRow),
      totalCount:
        raw && !Array.isArray(raw)
          ? Number(raw.totalCount ?? rows.length)
          : rows.length,
    };
  };