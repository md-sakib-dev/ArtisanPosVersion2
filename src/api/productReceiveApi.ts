import api from "./axios";

/* ================================================================
   TYPES
================================================================ */

/**
 * Pending challan returned by:
 * GET /api/ProductReceives/pending-chalans
 */
export interface PendingChallan {
  referenceNumber: string;
  productInType: string;
  inDate: string;
  senderRemarks: string | null;
}

/**
 * Product row returned by:
 * GET /api/ProductReceives/by-reference/{referenceNumber}
 */
export interface ProductReceiveDetail {
  productId: number;
  shortName: string;
  fullName: string;
  barcode: string;
  challanQty: number;
  receivedQty: number;
  salesPrice: number;
}

/* ================================================================
   DELIVERY TYPES
================================================================ */

/** One option of GET /api/Dropdown/delivery-types. */
export interface DeliveryTypeOption {
  /** Code sent back with a load, e.g. FACTORY / STOCK_TRANSFER. */
  value: string;
  /** Label shown in the dropdown, e.g. Factory / STOCK Transfer. */
  text: string;
}

interface DeliveryTypesRawResponse {
  success?: boolean;
  message?: string;
  data?: DeliveryTypeOption[] | null;
}

/**
 * GET /api/Dropdown/delivery-types
 *
 * Returns the delivery types used by the Delivery Type dropdown.
 */
export const getDeliveryTypes =
  async (): Promise<DeliveryTypeOption[]> => {
    const response = await api.get<DeliveryTypesRawResponse>(
      "Dropdown/delivery-types"
    );

    const body = response.data;

    if (!Array.isArray(body?.data)) {
      return [];
    }

    return body.data
      .map((option) => ({
        value: String(option.value ?? "").trim(),
        text: String(option.text ?? option.value ?? "").trim(),
      }))
      .filter((option) => option.value !== "");
  };

/* ================================================================
   GET PENDING CHALLANS
================================================================ */

interface PendingChalansRawResponse {
  success: boolean;
  message: string;
  data: PendingChallan[] | null;
}

export interface PendingChalansResponse {
  success: boolean;
  message: string;
  data: PendingChallan[];
}

/**
 * GET /api/ProductReceives/pending-chalans
 *
 * Returns all challans waiting to be received.
 */
export const getPendingChallans =
  async (): Promise<PendingChalansResponse> => {
    const response = await api.get<PendingChalansRawResponse>(
      "ProductReceives/pending-chalans"
    );

    const body = response.data;

    return {
      success: body?.success ?? false,
      message: body?.message ?? "",
      data: Array.isArray(body?.data)
        ? body.data.map((challan) => ({
            referenceNumber: challan.referenceNumber,
            productInType: challan.productInType,
            inDate: challan.inDate,
            senderRemarks: challan.senderRemarks ?? null,
          }))
        : [],
    };
  };

/* ================================================================
   GET PRODUCT RECEIVE DETAILS
================================================================ */

interface ByReferenceRawResponse {
  success: boolean;
  message: string;
  data: ProductReceiveDetail[] | null;
  pagination?: unknown;
}

export interface ProductReceiveDetailsResponse {
  success: boolean;
  message: string;
  data: ProductReceiveDetail[];
}

/**
 * GET /api/ProductReceives/by-reference/{referenceNumber}
 *
 * Returns all products belonging to a challan.
 */
export const getProductReceiveByReference = async (
  referenceNumber: string
): Promise<ProductReceiveDetailsResponse> => {

  const response = await api.get<ByReferenceRawResponse>(
    `ProductReceives/by-reference/${encodeURIComponent(referenceNumber)}`
  );
console.log("getProductReceiveByReference response body:", response.data);
  const body = response.data;

  return {
    success: body?.success ?? false,
    message: body?.message ?? "",
    data: Array.isArray(body?.data) ? body.data : [],
  };
};

/* ================================================================
   RECEIVE CHALLAN
================================================================ */
export interface ReceiveChalanDetail {
  productId: number;
  barcode: string;
  receivedQty: number;
  
}
export interface ReceiveChalanPayload {
  master: {
    referenceNumber: string;
    receiverRemarks: string;
  };
  details: ReceiveChalanDetail[];
}

export interface ReceiveChalanResponse {
  success: boolean;
  message: string;
}

/**
 * PUT /api/ProductReceives/receive-chalan
 *
 * Receives a pending challan.
 */
export const receiveChalan = async (
  payload: ReceiveChalanPayload
): Promise<ReceiveChalanResponse> => {
  console.log("receiveChalan payload:", payload); 
  const response = await api.put<ReceiveChalanResponse>(
    "ProductReceives/receive-chalan",
    payload
  );

  return response.data;
};

/* ================================================================
   PRODUCT RECEIVE REPORT
================================================================ */

/** One row of GET /api/reports/product-receive. */
export interface ProductReceiveReportRow {
  transferTime: string;
  transferTo: string;
  stockTransferNo: string;
  barcode: string;
  productName: string;
  price: number;
  transferQty: number;
  group: string;
  type: string;
  category: string;
  style: string;
  brand: string;
  size: string;
  color: string;
  remarks: string;
}

export interface ProductReceiveReportParams {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  pageNumber?: number;
  pageSize?: number;
}

export interface ProductReceiveReportResponse {
  success: boolean;
  message: string;
  data: ProductReceiveReportRow[];
  totalCount: number;
}

interface RawProductReceiveReportResponse {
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

const mapProductReceiveReportRow = (
  row: Record<string, unknown>
): ProductReceiveReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    transferTime: text(row.transferTime),
    transferTo: text(row.transferTo),
    stockTransferNo: text(row.stockTransferNo),
    barcode: text(row.barcode),
    productName: text(row.productName),
    price: Number(row.price ?? 0),
    transferQty: Number(row.transferQty ?? 0),
    group: text(row.group),
    type: text(row.type),
    category: text(row.category),
    style: text(row.style),
    brand: text(row.brand),
    size: text(row.size),
    color: text(row.color),
    remarks: text(row.remarks),
  };
};

/**
 * GET /api/reports/product-receive?startDate=&endDate=
 *
 * Product receipts between the two dates, one row per received
 * product. The list is paged server-side, so a wide page is requested
 * to show the whole range in one grid.
 */
export const getProductReceiveReport = async (
  params: ProductReceiveReportParams
): Promise<ProductReceiveReportResponse> => {
  const response = await api.get<RawProductReceiveReportResponse>(
    "reports/product-receive",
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
    data: rows.map(mapProductReceiveReportRow),
    totalCount:
      raw && !Array.isArray(raw)
        ? Number(raw.totalCount ?? rows.length)
        : rows.length,
  };
};