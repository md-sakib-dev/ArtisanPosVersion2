
import api from "./axios";

/* ------------------------------------------------------------------ */
/* Approval: pending return requests                                    */
/* ------------------------------------------------------------------ */

/**
 * One pending Product Return Request in the approval grid.
 * Mirrors the header fields of SaveReturnPayload plus identity/timestamps.
 */
export interface PendingReturnRequest {
  returnRequestId: number;
  requestNumber: string; // e.g. PR-00001
  customerContact: string;
  requestBy: string;
  requestAt: string; // ISO date-time
  items: PendingReturnItem[];
}

/** One product line of a pending return request. */
export interface PendingReturnItem {
  barcode: string;
  invoiceNumber: string;
  productName: string;
  qty: number;
  unitPrice: number;
  discount: number; // line discount amount
  totalPrice: number;
  netPrice: number;
  vat: number; // percent per product
}

/* ------------------------------------------------------------------ */
/* Dummy data (approval)                                                */
/* ------------------------------------------------------------------ */

const DUMMY_PENDING_REQUESTS: PendingReturnRequest[] = [
  {
    returnRequestId: 1,
    requestNumber: "PR-00001",
    customerContact: "01712345678",
    requestBy: "Sakib",
    requestAt: "2026-09-27T10:30:00",
    items: [
      {
        barcode: "0030111899",
        invoiceNumber: "INV-001",
        productName: "BOYS EX.TROUSER ARTISAN 10-12Y",
        qty: 1,
        unitPrice: 795,
        discount: 15,
        totalPrice: 795,
        netPrice: 780,
        vat: 7.5,
      },
      {
        barcode: "0010084786",
        invoiceNumber: "INV-001",
        productName: "MEN'S EX.SHIRT ARTISAN 17.5 F/S",
        qty: 2,
        unitPrice: 1500,
        discount: 0,
        totalPrice: 3000,
        netPrice: 3000,
        vat: 7.5,
      },
    ],
  },
  {
    returnRequestId: 2,
    requestNumber: "PR-00002",
    customerContact: "01812345678",
    requestBy: "Rahim",
    requestAt: "2026-09-27T11:45:00",
    items: [
      {
        barcode: "0030111897",
        invoiceNumber: "INV-002",
        productName: "BOYS EX.TROUSER ARTISAN 10-12 Y EX.TR",
        qty: 3,
        unitPrice: 795,
        discount: 50,
        totalPrice: 2385,
        netPrice: 2335,
        vat: 7.5,
      },
    ],
  },
];

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Get all pending Product Return Requests (approval grid).
 * Dummy implementation; replace with the real endpoint when ready.
 */
export const getPendingReturnRequests = async (): Promise<{
  success: boolean;
  message: string;
  data: PendingReturnRequest[];
}> => {
  await delay(500);
  return {
    success: true,
    message: "",
    data: DUMMY_PENDING_REQUESTS,
  };
};

/**
 * Approve a pending Product Return Request.
 * Dummy implementation; replace with the real endpoint when ready.
 */
export const approveReturnRequest = async (
  returnRequestId: number
): Promise<SaveReturnResponse> => {
  await delay(600);
   
  console.log("POST ProductReturns/approve:", returnRequestId);
  return { success: true, message: "Return request approved successfully." };
};

/**
 * Discard (reject) a pending Product Return Request.
 * Dummy implementation; replace with the real endpoint when ready.
 */
export const discardReturnRequest = async (
  returnRequestId: number
): Promise<SaveReturnResponse> => {
  await delay(600);
   
  console.log("POST ProductReturns/discard:", returnRequestId);
  return { success: true, message: "Return request discarded successfully." };
};

/*
 * Real-backend versions (enable when endpoints exist):
 *
 * export const getPendingReturnRequests = async () => {
 *   const response = await api.get<PendingReturnRequestsResponse>(
 *     "ProductReturns/pending"
 *   );
 *   return response.data;
 * };
 *
 * export const approveReturnRequest = async (returnRequestId: number) => {
 *   const response = await api.post<SaveReturnResponse>(
 *     `ProductReturns/${returnRequestId}/approve`
 *   );
 *   return response.data;
 * };
 *
 * export const discardReturnRequest = async (returnRequestId: number) => {
 *   const response = await api.post<SaveReturnResponse>(
 *     `ProductReturns/${returnRequestId}/discard`
 *   );
 *   return response.data;
 * };
 */

export interface InvoiceLine {
  barcode: string;
  productName: string;
  soldQty: number;
  unitPrice: number;
  discount: number;
  vat: number; // percent per product, matches products.json convention
}

/** Invoice header + lines, as returned by the find endpoint. */
export interface Invoice {
  invoiceNumber: string;
  invoiceDate: string; // ISO date
  customerContact: string;
  lines: InvoiceLine[];
}

/** Row of the return items table. */
export interface ReturnItem {
  barcode: string;
  invoiceNumber: string;
  productName: string;
  qty: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
  netPrice: number;
  vat: number; // percent — needed for VAT calculation
  maxQty: number; // sold qty minus already-added return qty
}

export interface SaveReturnPayload {
  customerContact: string;
  items: {
    invoiceNumber: string;
    barcode: string;
    productName: string;
    qty: number;
    unitPrice: number;
    discount: number;
    totalPrice: number;
    netPrice: number;
    vat: number;
  }[];
  totalPrice: number;
  discount: number;
  priceAfterDiscount: number;
  vatAmount: number;
  priceIncludingVat: number;
}

export interface SaveReturnResponse {
  success: boolean;
  message: string;
}

/* ------------------------------------------------------------------ */
/* Dummy data                                                           */
/* ------------------------------------------------------------------ */

const DUMMY_INVOICES: Invoice[] = [
  {
    invoiceNumber: "INV-001",
    invoiceDate: "2026-09-24",
    customerContact: "01712345678",
    lines: [
      {
        barcode: "0030111899",
        productName: "BOYS EX.TROUSER ARTISAN 10-12Y",
        soldQty: 3,
        unitPrice: 795,
        discount: 45,
        vat: 7.5,
      },
      {
        barcode: "0010084786",
        productName: "MEN'S EX.SHIRT ARTISAN 17.5 F/S",
        soldQty: 2,
        unitPrice: 1500,
        discount: 0,
        vat: 7.5,
      },
    ],
  },
  {
    invoiceNumber: "INV-002",
    invoiceDate: "2026-09-22",
    customerContact: "01712345678",
    lines: [
      {
        barcode: "0030111897",
        productName: "BOYS EX.TROUSER ARTISAN 10-12 Y EX.TR",
        soldQty: 5,
        unitPrice: 795,
        discount: 50,
        vat: 7.5,
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* API calls (dummy-backed)                                             */
/* ------------------------------------------------------------------ */

/**
 * Find invoices by customer contact + barcode.
 * Dummy implementation filters the local fixtures; the barcode must
 * exist in the invoice's sales details, per the page spec.
 */
export const findInvoicesByContactAndBarcode = async (
  customerContact: string,
  barcode: string
): Promise<{ success: boolean; message: string; data: Invoice[] }> => {
  await delay(500); // simulate network latency for realistic UX

  const contact = customerContact.trim();
  const code = barcode.trim();

  const matches = DUMMY_INVOICES.filter(
    (inv) =>
      inv.customerContact === contact &&
      inv.lines.some((l) => l.barcode === code)
  );

  return {
    success: true,
    message: "",
    data: matches,
  };
};

/**
 * Save a product return request.
 * Dummy implementation validates and echoes success; replace the body
 * with `api.post("ProductReturns", payload)` when the backend is ready.
 */
export const saveReturnRequest = async (
  payload: SaveReturnPayload
): Promise<SaveReturnResponse> => {
  await delay(700); // simulate network latency

  // Simulated backend validation
  if (!payload.customerContact.trim()) {
    return { success: false, message: "Customer contact is required." };
  }
  if (!payload.items.length) {
    return { success: false, message: "At least one return item is required." };
  }

   
  console.log("POST ProductReturns payload:", payload);

  return {
    success: true,
    message: `Return request for ${payload.items.length} item(s) saved successfully.`,
  };
};

/*
 * Real-backend versions (enable when endpoints exist):
 *
 * export const findInvoicesByContactAndBarcode = async (
 *   customerContact: string,
 *   barcode: string
 * ) => {
 *   const response = await api.get<{ success: boolean; message: string; data: Invoice[] }>(
 *     "ProductReturns/find-invoices",
 *     { params: { customerContact, barcode } }
 *   );
 *   return response.data;
 * };
 *
 * export const saveReturnRequest = async (payload: SaveReturnPayload) => {
 *   const response = await api.post<SaveReturnResponse>("ProductReturns", payload);
 *   return response.data;
 * };
 */

/* ------------------------------------------------------------------ */
/* POST /api/ProductReturns — barcode-based return request             */
/* ------------------------------------------------------------------ */

/** One detail line of the save payload. */
export interface ProductReturnDetailDto {
  productId: number;
  barcode: string;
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
  vatCategoryId: number;
}

/** POST /api/ProductReturns body — master + details. */
export interface ProductReturnPayload {
  master: {
    customerContactNumber: string;
    productPrice: number;
    discountAmount: number;
    priceAfterDiscount: number;
    vatBeforeDiscount: number;
    vatAfterDiscount: number;
    grossValue: number;
    counterId: number;
  };
  details: ProductReturnDetailDto[];
}

export interface ProductReturnResponse {
  success: boolean;
  message: string;
}

/** POST /api/ProductReturns — save a product return request. */
export const createProductReturn = async (
  payload: ProductReturnPayload
): Promise<ProductReturnResponse> => {
  const response = await api.post<ProductReturnResponse>(
    "ProductReturns",
    payload
  );
  return response.data;
};





export interface ProductReturnMaster {
  returnId: number;
  requestType: string;
  returnRequestNo: string;
  /** Redeem reference the return was raised against, when it has one. */
  redeemReferenceNo?: string;
  customerContactNumber: string;
  productPrice: number;
  discountAmount: number;
  priceAfterDiscount: number;
  vatBeforeDiscount: number;
  vatAfterDiscount: number;
  grossValue: number;
  createdBy: number;
  createdAt: string;
}

export interface ProductReturnDetail {
  detailId: number;
  returnId: number;
  productId: number;
  barcode: string;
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
  vatCategoryId: number;
}

export interface ProductReturnDetailsResponse {
  master: ProductReturnMaster;
  details: ProductReturnDetail[];
}

export interface ActionResponse {
  success: boolean;
  message?: string;
}

interface RawApiResponse<T> {
  success?: boolean;
  message?: string;
  data: T;
}

/** 1. Get all pending product returns (handling wrapped or direct array responses) */
export const getPendingProductReturns = async (): Promise<ProductReturnMaster[]> => {
  const response = await api.get<RawApiResponse<ProductReturnMaster[]> | ProductReturnMaster[]>(
    "ProductReturns"
  );
  
  const body = response.data;
  console.log("getPendingProductReturns response body:", body);

  // Handle both direct array responses and wrapped { success, data } responses
  if (Array.isArray(body)) {
    return body;
  }
  if (body && typeof body === "object" && "data" in body && Array.isArray(body.data)) {
    return body.data;
  }

  return [];
};

/* ------------------------------------------------------------------ */
/* GET /api/ProductReturns/customer-recent-products                    */
/* ------------------------------------------------------------------ */

/** One product the customer bought recently (candidate for return). */
export interface CustomerRecentProduct {
  productId: number;
  barcode: string;
  productName: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  discountPercent: number;
  invoiceNo: string;
  invoiceDate: string; // ISO date-time
}

export interface CustomerRecentProductsResponse {
  success: boolean;
  message: string;
  data: CustomerRecentProduct[];
  pagination?: {
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  } | null;
}

/**
 * GET /api/ProductReturns/customer-recent-products?customerPhone=...
 * Products a customer recently purchased — used to pick a return line.
 */
export const getCustomerRecentProducts = async (
  customerPhone: string
): Promise<CustomerRecentProductsResponse> => {
  const response = await api.get<CustomerRecentProductsResponse>(
    "ProductReturns/customer-recent-products",
    { params: { customerPhone: customerPhone.trim() } }
  );

  const body = response.data;
  return {
    success: body?.success ?? false,
    message: body?.message ?? "",
    data: Array.isArray(body?.data) ? body.data : [],
    pagination: body?.pagination ?? null,
  };
};

/* ------------------------------------------------------------------ */
/* GET /api/ProductReturns/verify-sale                                 */
/* ------------------------------------------------------------------ */

/** Sale line returned by verify-sale for a barcode + invoice pair. */
export interface VerifiedSale {
  productId: number;
  barcode: string;
  productName: string;
  qty: number; // sold quantity
  unitPrice: number;
  totalPrice: number;
  discountPercent: number;
  unitPriceAfterDiscount?: number;
  totalPriceAfterDiscount?: number;
  unitVAT?: number;
  unitVATAfterDiscount?: number;
  vatPercent?: number;
  vatCategoryId?: number;
  invoiceNo: string;
  invoiceDate: string; // ISO date-time
  isValid?: boolean; // not returned by every backend build
}

export interface VerifySaleResponse {
  success: boolean;
  message: string;
  data: VerifiedSale | null;
  pagination?: {
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  } | null;
}

/**
 * GET /api/ProductReturns/verify-sale?Barcode=...&InvoiceNumber=...
 * Confirms the barcode was sold on that invoice and returns the sale line.
 */
export const verifySale = async (
  barcode: string,
  invoiceNumber: string
): Promise<VerifySaleResponse> => {
  const response = await api.get<VerifySaleResponse>(
    "ProductReturns/verify-sale",
    {
      params: {
        Barcode: barcode.trim(),
        InvoiceNumber: invoiceNumber.trim(),
      },
    }
  );

  const body = response.data;
  return {
    success: body?.success ?? false,
    message: body?.message ?? "",
    data: body?.data ?? null,
    pagination: body?.pagination ?? null,
  };
};

/* ------------------------------------------------------------------ */
/* GET /api/ProductReturns/approved — approved returns for Exchange     */
/* ------------------------------------------------------------------ */

/** One approved product return row shown in the Exchange list. */
export interface ApprovedProductReturn {
  returnId: number;
  requestType: string;
  returnRequestNo: string;
  /** Redeem reference the return was raised against, when it has one. */
  redeemReferenceNo?: string;
  customerContactNumber: string;
  productPrice: number;
  discountAmount: number;
  priceAfterDiscount: number;
  vatBeforeDiscount: number;
  vatAfterDiscount: number;
  grossValue: number;
}

/** GET /api/ProductReturns/approved — every approved return request. */
export const getApprovedProductReturns = async (): Promise<
  ApprovedProductReturn[]
> => {
  const response = await api.get<
    RawApiResponse<ApprovedProductReturn[]> | ApprovedProductReturn[]
  >("ProductReturns/approved");

  const body = response.data;

  // Handle both direct array responses and wrapped { success, data } responses
  if (Array.isArray(body)) {
    return body;
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray(body.data)
  ) {
    return body.data;
  }

  return [];
};

/** 2. Get return details by returnId when load button is clicked */
export const getProductReturnDetails = async (
  returnId: number
): Promise<ProductReturnDetailsResponse> => {
  const response = await api.get<RawApiResponse<ProductReturnDetailsResponse> | ProductReturnDetailsResponse>(
    `ProductReturns/${returnId}`
  );
  
  const body = response.data;
  if (body && typeof body === "object" && "master" in body) {
    return body as ProductReturnDetailsResponse;
  }
  if (body && typeof body === "object" && "data" in body) {
    return (body as RawApiResponse<ProductReturnDetailsResponse>).data;
  }

  throw new Error("Invalid response structure for return details");
};

/* ------------------------------------------------------------------ */
/* PATCH /api/ProductReturns/{returnId}/refund — pay out the refund     */
/* ------------------------------------------------------------------ */

/** Refund details captured on the Sales Refund page. */
export interface RefundProductReturnPayload {
  /** "Cash" or "Credit slip". */
  refundType: string;
  /** Only sent for a credit slip refund. */
  creditSlipNo?: string;
  /** Amount handed back to the customer. */
  refundAmount: number;
}

/** PATCH /api/ProductReturns/{returnId}/refund — refund an approved return. */
export const refundProductReturn = async (
  returnId: number,
  payload: RefundProductReturnPayload
): Promise<ActionResponse> => {
  const response = await api.patch<ActionResponse>(
    `ProductReturns/${returnId}/refund`,
    payload
  );

  const body = response.data;

  return {
    success: body?.success ?? true,
    message: body?.message ?? "Refund processed successfully.",
  };
};

/** 3. Update authorization status (1 for Approve, 2 for Discard) */
export const updateProductReturnStatus = async (
  returnId: number,
  status: 1 | 2
): Promise<ActionResponse> => {
  console.log(`Updating product return ${returnId} status to ${status}`);

  // Matching your redeem request pattern (adjust to PUT or PATCH depending on backend preference)
  const response = await api.patch<ActionResponse>(
    `ProductReturns/${returnId}/authorization-status`,
     status 
  );

  const body = response.data;

  return {
    success: body?.success ?? true,
    message: body?.message ?? "Status updated successfully.",
  };
};