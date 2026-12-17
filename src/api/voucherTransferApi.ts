import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface VoucherTransferApiItem {
  referenceNumber: string;
  voucherSerial: string;
  voucherAmount: number;
}

export interface VoucherTransferResponse {
  success: boolean;
  message: string;
  data: VoucherTransferApiItem[];
  pagination: null;
}

export interface VoucherTransferMasterDto {
  referenceNumber: string;
  outToBranchId: number;
  remarks: string | null;
}

export interface VoucherTransferDetailDto {
  voucherSerial: string;
}

export interface VoucherTransferRequestDto {
  master: VoucherTransferMasterDto;
  details: VoucherTransferDetailDto[];
}

export interface SaveVoucherTransferResponse {
  success: boolean;
  message: string;
  data: unknown;
  pagination: null;
}

/* ------------------------------------------------------------------ */
/* Get Vouchers                                                        */
/* ------------------------------------------------------------------ */

/**
 * GET /api/VoucherTransfers
 *
 * Retrieves vouchers available for transfer.
 */
export const getVoucherTransfers = async (): Promise<VoucherTransferResponse> => {
  const response = await api.get<VoucherTransferResponse>(
    "VoucherTransfers"
  );

  return {
    success: response.data?.success ?? false,
    message: response.data?.message ?? "",
    data: response.data?.data ?? [],
    pagination: null,
  };
};

/* ------------------------------------------------------------------ */
/* Save Voucher Transfer                                               */
/* ------------------------------------------------------------------ */

/**
 * POST /api/VoucherTransfers
 *
 * master.referenceNumber = selected voucher reference number
 * master.outToBranchId = destination branch
 * details = selected voucher serials
 */
export const createVoucherTransfer = async (
  dto: VoucherTransferRequestDto
): Promise<SaveVoucherTransferResponse> => {
  console.log("createVoucherTransfer dto:", dto);

  const response = await api.post<SaveVoucherTransferResponse>(
    "VoucherTransfers",
    dto
  );

  return {
    success: response.data?.success ?? false,
    message: response.data?.message ?? "",
    data: response.data?.data ?? null,
    pagination: null,
  };
};

/* ------------------------------------------------------------------ */
/* Gift Voucher Transfer Report                                        */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/gift-voucher-transfer. */
export interface GiftVoucherTransferReportRow {
  voucherTransferNo: string;
  transferTime: string;
  transferTo: string;
  serial: string;
  amount: number;
  remarks: string;
}

export interface GiftVoucherTransferReportParams {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  pageNumber?: number;
  pageSize?: number;
}

export interface GiftVoucherTransferReportResponse {
  success: boolean;
  message: string;
  data: GiftVoucherTransferReportRow[];
  totalCount: number;
}

interface RawGiftVoucherTransferReportResponse {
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

const mapGiftVoucherTransferReportRow = (
  row: Record<string, unknown>
): GiftVoucherTransferReportRow => {
  const text = (value: unknown): string =>
    typeof value === "string" ? value : value == null ? "" : String(value);

  return {
    voucherTransferNo: text(row.voucherTransferNo),
    transferTime: text(row.transferTime),
    transferTo: text(row.transferTo),
    serial: text(row.serial),
    amount: Number(row.amount ?? 0),
    remarks: text(row.remarks),
  };
};

/**
 * GET /api/reports/gift-voucher-transfer?startDate=&endDate=
 *
 * Gift voucher transfers between the two dates, one row per transferred
 * voucher. The list is paged server-side, so a wide page is requested
 * to show the whole range in one grid.
 */
export const getGiftVoucherTransferReport = async (
  params: GiftVoucherTransferReportParams
): Promise<GiftVoucherTransferReportResponse> => {
  const response = await api.get<RawGiftVoucherTransferReportResponse>(
    "reports/gift-voucher-transfer",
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
    data: rows.map(mapGiftVoucherTransferReportRow),
    totalCount:
      raw && !Array.isArray(raw)
        ? Number(raw.totalCount ?? rows.length)
        : rows.length,
  };
};