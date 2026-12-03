import api from "./axios";
import type {
  MasterProduct,
  RegularSaleBarcodeResponse,
} from "../types/product";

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