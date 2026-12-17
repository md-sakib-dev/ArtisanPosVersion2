export interface MasterProduct {
  id: number;
  barcode: string;
  prodName: string;
  group: string;
  type: string;
  category: string | null;
  style: string | null;
  brandName: string;
  size: string;
  color: string | null;
  unitPrice: number;
  disc: number;
  vatCategoryId: number;
  vat: number;
  productDescription: string;
  /** Stock on hand, when the lookup supplied it. */
  stockQuantity?: number;
  /** False when the product may not take an invoice-level discount. */
  allowInvoiceDiscount?: boolean;
}
export interface SlipCheckResponse {
  id: number;
  slipNumber: string;
  status: boolean;
  expiredDate: Date;
  slipAmount: number;

}
export interface VoucherCheckResponse {
  id: number;
  voucherNumber: string;
  status: boolean;
  expiredDate: Date;
  voucherAmount: number;

}

export interface RegularSaleBarcodeProduct {
  productId: number;
  barcode: string;
  shortName: string;
  fullName: string;
  stockQuantity: number;
  salesPrice: number;
  vatPercent: number;
   vatCategoryId: number;
  discountPercent: number;
  allowInvoiceDiscount?: boolean;
}

export interface RegularSaleBarcodeResponse {
  success: boolean;
  message: string;
  data: RegularSaleBarcodeProduct | null;
  pagination: unknown;
}

export interface ProductApiResponse {
  success: boolean;
  statusCode: number;
  message: string;
  warnings: string[];
  errors: string[] | null;
  meta: {
    timestamp: string;
    totalCount: number;
    page: number;
    limit: number;
  };
  data: MasterProduct[];
}