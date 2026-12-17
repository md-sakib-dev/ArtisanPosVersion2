import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One product line inside a product-return report row. */
export interface ProductReturnReportProduct {
  barcode: string;
  productName: string;
  invoiceNo: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  discountPercent: number;
  unitPriceAfterDiscount: number;
  totalPriceAfterDiscount: number;
  unitVAT: number;
  unitVATAfterDiscount: number;
  vatPercent: number;
}

/** One return request row of GET /api/reports/product-return-report. */
export interface ProductReturnReportRow {
  returnRequestNo: string;
  customerContactNumber: string;
  createdAt: string;
  productPrice: number;
  discountAmount: number;
  priceAfterDiscount: number;
  vatBeforeDiscount: number;
  vatAfterDiscount: number;
  grossValue: number;
  returnType: string;
  retRefNo: string;
  refundType: string;
  products: ProductReturnReportProduct[];
}

export interface ProductReturnReportResponse {
  success: boolean;
  message: string;
  data: ProductReturnReportRow[];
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

const mapProduct = (
  row: Record<string, unknown>
): ProductReturnReportProduct => ({
  barcode: text(row.barcode),
  productName: text(row.productName),
  invoiceNo: text(row.invoiceNo),
  qty: num(row.qty),
  unitPrice: num(row.unitPrice),
  totalPrice: num(row.totalPrice),
  discountPercent: num(row.discountPercent),
  unitPriceAfterDiscount: num(row.unitPriceAfterDiscount),
  totalPriceAfterDiscount: num(row.totalPriceAfterDiscount),
  unitVAT: num(row.unitVAT),
  unitVATAfterDiscount: num(row.unitVATAfterDiscount),
  vatPercent: num(row.vatPercent),
});

const mapRow = (row: Record<string, unknown>): ProductReturnReportRow => ({
  returnRequestNo: text(row.returnRequestNo),
  customerContactNumber: text(row.customerContactNumber),
  createdAt: text(row.createdAt),
  productPrice: num(row.productPrice),
  discountAmount: num(row.discountAmount),
  priceAfterDiscount: num(row.priceAfterDiscount),
  vatBeforeDiscount: num(row.vatBeforeDiscount),
  vatAfterDiscount: num(row.vatAfterDiscount),
  grossValue: num(row.grossValue),
  returnType: text(row.returnType),
  retRefNo: text(row.retRefNo),
  refundType: text(row.refundType),
  products: Array.isArray(row.products)
    ? row.products.map((p) => mapProduct(p as Record<string, unknown>))
    : [],
});

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

/**
 * GET /api/reports/product-return-report?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 * Rows live under data.items[].
 */
export const getProductReturnReport = async (
  startDate: string,
  endDate: string
): Promise<ProductReturnReportResponse> => {
  const response = await api.get<{
    success?: boolean;
    message?: string;
    data?:
      | Record<string, unknown>[]
      | { items?: Record<string, unknown>[] }
      | null;
  }>("reports/product-return-report", { params: { startDate, endDate } });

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
