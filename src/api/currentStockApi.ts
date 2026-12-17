import api from "./axios";

/* ------------------------------------------------------------------ */
/* GET /api/CurrentStocks/by-barcode/{barcode}                          */
/* ------------------------------------------------------------------ */

/**
 * Full response envelope:
 * { success, message, data: CurrentStock | null, pagination }
 */
interface RawCurrentStockResponse {
  success: boolean;
  message: string;
  data: Record<string, unknown> | null;
  pagination: unknown | null;
}

export interface CurrentStockResponse {
  success: boolean;
  message: string;
  data: CurrentStock | null;
}

/**
 * Map one raw stock row to the CurrentStock read model.
 * Tolerant of casing/field-name drift (productId / ProductId / id, …).
 */
const attribute = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;

/**
 * First usable number among `keys`. field drift means the canonical key
 * is missing entirely, so a present `0` is still respected.
 */
const firstNumber = (
  row: Record<string, unknown>,
  keys: string[],
  fallback = 0
): number => {
  for (const key of keys) {
    const value = row[key];

    if (value === undefined || value === null || value === "") continue;

    const parsed = Number(value);

    if (Number.isFinite(parsed)) return parsed;
  }

  return fallback;
};

const mapCurrentStock = (row: Record<string, unknown>): CurrentStock => ({
  productId: firstNumber(row, [
    "productId",
    "ProductId",
    "productID",
    "id",
  ]),
  barcode: String(row.barcode ?? row.Barcode ?? ""),
  shortName: String(row.shortName ?? row.ShortName ?? ""),
  fullName: String(row.fullName ?? row.FullName ?? ""),
  quantity: firstNumber(row, [
    "quantity",
    "Quantity",
    "qty",
    "currentQty",
    "currentQuantity",
    "stockQty",
    "stockQuantity",
    "availableQty",
    "availableQuantity",
    "balanceQty",
  ]),
  salesPrice: firstNumber(row, [
    "salesPrice",
    "SalesPrice",
    "salePrice",
    "price",
  ]),
  vatPercent: firstNumber(row, ["vatPercent", "VatPercent", "vat"]),
  productGroup: attribute(row.productGroup ?? row.ProductGroup),
  productType: attribute(row.productType ?? row.ProductType),
  productCategory: attribute(row.productCategory ?? row.ProductCategory),
  productStyle: attribute(row.productStyle ?? row.ProductStyle),
  productBrand: attribute(row.productBrand ?? row.ProductBrand),
  productSize: attribute(row.productSize ?? row.ProductSize),
  productColor: attribute(row.productColor ?? row.ProductColor),
});

export interface CurrentStock {
  productId: number;
  barcode: string;
  shortName: string;
  fullName: string;
  quantity: number;
  salesPrice: number;
  vatPercent: number;
  /* Product attributes printed on the stock transfer challan. */
  productGroup?: string | null;
  productType?: string | null;
  productCategory?: string | null;
  productStyle?: string | null;
  productBrand?: string | null;
  productSize?: string | null;
  productColor?: string | null;
}

/**
 * Look up the current stock of a product by its barcode.
 * Returns the raw envelope — callers must check `success` and `data`
 * before using the stock row. HTTP-level failures (404, network, …)
 * still throw axios errors for the caller's catch block.
 */
export const getCurrentStockByBarcode = async (
  barcode: string
): Promise<CurrentStockResponse> => {
  const response = await api.get<RawCurrentStockResponse>(
    `CurrentStocks/by-barcode/${encodeURIComponent(barcode)}`
  );
  return {
    success: response.data?.success ?? false,
    message: response.data?.message ?? "",
    data: response.data?.data ? mapCurrentStock(response.data.data) : null,
  };
};
