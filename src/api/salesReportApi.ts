import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One product line inside a sales-report invoice. */
export interface SalesReportProduct {
  productName: string;
  productDescription: string;
  barcode: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  unitPriceExVat: number;
  totalPriceExVat: number;
  afterDiscount: number;
  discountAmount: number;
  vatAmount: number;
  vatPercent: number;
}

/** One invoice row of GET /api/reports/sales-report. */
export interface SalesReportInvoice {
  invoiceNo: string;
  invoiceDate: string;
  invoiceCreatedTime: string;
  totalProductPrice: number;
  paymentType: string;
  totalPayableAmount: number;
  totalReceivedAmount: number;
  discountType: string;
  discountAmount: number;
  adjustmentAmount: number;
  vat: number;
  cashReceived: number;
  cashRefund: number;
  cardPaymentAmount: number;
  cardType: string;
  posMachine: string;
  cardNo: string;
  mobilePaymentAmount: number;
  mobilePaymentType: string;
  mobileNo: string;
  giftVoucherNo: string;
  voucherAmount: number;
  voucherType: string;
  products: SalesReportProduct[];
}

export interface SalesReportResponse {
  success: boolean;
  message: string;
  data: SalesReportInvoice[];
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

const mapProduct = (row: Record<string, unknown>): SalesReportProduct => ({
  productName: text(row.productName),
  productDescription: text(row.productDescription),
  barcode: text(row.barcode),
  quantity: num(row.quantity),
  unitPrice: num(row.unitPrice),
  totalPrice: num(row.totalPrice),
  unitPriceExVat: num(row.unitPriceExVat),
  totalPriceExVat: num(row.totalPriceExVat),
  afterDiscount: num(row.afterDiscount),
  discountAmount: num(row.discountAmount),
  vatAmount: num(row.vatAmount),
  vatPercent: num(row.vatPercent),
});

const mapInvoice = (row: Record<string, unknown>): SalesReportInvoice => ({
  invoiceNo: text(row.invoiceNo),
  invoiceDate: text(row.invoiceDate),
  invoiceCreatedTime: text(row.invoiceCreatedTime),
  totalProductPrice: num(row.totalProductPrice),
  paymentType: text(row.paymentType),
  totalPayableAmount: num(row.totalPayableAmount),
  totalReceivedAmount: num(row.totalReceivedAmount),
  discountType: text(row.discountType),
  discountAmount: num(row.discountAmount),
  adjustmentAmount: num(row.adjustmentAmount),
  vat: num(row.vat),
  cashReceived: num(row.cashReceived),
  cashRefund: num(row.cashRefund),
  cardPaymentAmount: num(row.cardPaymentAmount),
  cardType: text(row.cardType),
  posMachine: text(row.posMachine),
  cardNo: text(row.cardNo),
  mobilePaymentAmount: num(row.mobilePaymentAmount),
  mobilePaymentType: text(row.mobilePaymentType),
  mobileNo: text(row.mobileNo),
  giftVoucherNo: text(row.giftVoucherNo),
  voucherAmount: num(row.voucherAmount),
  voucherType: text(row.voucherType),
  products: Array.isArray(row.products)
    ? row.products.map((p) => mapProduct(p as Record<string, unknown>))
    : [],
});

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

/**
 * GET /api/reports/sales-report?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 * Rows live under data.items[] (never a bare array on this endpoint).
 */
export const getSalesReport = async (
  startDate: string,
  endDate: string
): Promise<SalesReportResponse> => {
  const response = await api.get<{
    success?: boolean;
    message?: string;
    data?:
      | Record<string, unknown>[]
      | { items?: Record<string, unknown>[] }
      | null;
  }>("reports/sales-report", { params: { startDate, endDate } });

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
    data: rows.map(mapInvoice),
  };
};
