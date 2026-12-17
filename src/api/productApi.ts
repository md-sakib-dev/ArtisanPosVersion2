import api from "./axios";
import type {
  MasterProduct,
  RegularSaleBarcodeResponse,
} from "../types/product";

/* ------------------------------------------------------------------ */
/* GET /api/reports/product-list — Product Report                      */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/product-list. */
export interface ProductListReportRow {
  productId: number;
  shortName: string;
  fullName: string;
  barcode: string;
  productGroup: string;
  productType: string;
  productCategory: string;
  productBrand: string;
  productSize: string;
  productStyle: string;
  productColor: string;
  productSeason: string;
  quantity: number;
  salesPrice: number;
  vatPercent: number;
}

export interface ProductListReportResponse {
  success: boolean;
  message: string;
  data: ProductListReportRow[];
}

/*
 * The endpoint may wrap rows in a container:
 *   { success, message, data: { items: [...] } }
 * Normalize to always expose a flat ProductListReportRow[] in data.
 */
interface ProductListRawResponse {
  success?: boolean;
  message?: string;
  data?:
    | Record<string, unknown>[]
    | { items?: Record<string, unknown>[] }
    | null;
}

const reportText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

const reportNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Map one raw row to the report read model (tolerant of field drift). */
const mapProductListRow = (
  row: Record<string, unknown>
): ProductListReportRow => ({
  productId: reportNumber(row.productId ?? row.id),
  shortName: reportText(row.shortName ?? row.productName ?? row.prodName),
  fullName: reportText(row.fullName ?? row.productDescription),
  barcode: reportText(row.barcode),
  productGroup: reportText(row.productGroup ?? row.group),
  productType: reportText(row.productType ?? row.type),
  productCategory: reportText(row.productCategory ?? row.category),
  productBrand: reportText(row.productBrand ?? row.brandName),
  productSize: reportText(row.productSize ?? row.size),
  productStyle: reportText(row.productStyle ?? row.style),
  productColor: reportText(row.productColor ?? row.color),
  productSeason: reportText(row.productSeason ?? row.season),
  quantity: reportNumber(row.quantity),
  salesPrice: reportNumber(row.salesPrice ?? row.unitPrice),
  vatPercent: reportNumber(row.vatPercent ?? row.vat),
});

/** GET /api/reports/product-list — every product for the product report. */
export const getProductListReport =
  async (): Promise<ProductListReportResponse> => {
    const response = await api.get<ProductListRawResponse>(
      "reports/product-list"
    );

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
      data: rows.map(mapProductListRow),
    };
  };

export const getProductByBarcode = async (
  barcode: string
): Promise<MasterProduct | null> => {
  const response = await api.get<RegularSaleBarcodeResponse>(
    `/RegularSales/barcode/${encodeURIComponent(barcode)}`
  );

  console.log("API response:", response.data);

  const payload = response.data;

  if (!payload?.success || !payload.data) {
    return null;
  }

  const p = payload.data;

  return {
    id: p.productId,
    barcode: p.barcode,
    prodName: p.shortName,
    group: "",
    type: "",
    category: null,
    style: null,
    brandName: "",
    size: "",
    color: null,
    unitPrice: p.salesPrice,
    /* The barcode lookup is the authority on this product's own discount. */
    disc: Number(p.discountPercent ?? 0),
    vat: p.vatPercent,
    vatCategoryId: Number(
      p.vatCategoryId ??
        (p as unknown as { vatCategooryId?: number }).vatCategooryId ??
        0
    ),
    productDescription: p.fullName,
    stockQuantity:
      typeof p.stockQuantity === "number" ? p.stockQuantity : undefined,
    /* Missing on older responses — treat it as allowed then. */
    allowInvoiceDiscount:
      typeof p.allowInvoiceDiscount === "boolean"
        ? p.allowInvoiceDiscount
        : undefined,
  };
};