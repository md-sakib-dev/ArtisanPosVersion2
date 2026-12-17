import api from "./axios";

export interface Branch {
  branchId: number;
  branchName: string;
  branchAddress: string;
  branchContact: string;
  vatRegNo: string;
  createdTime: string;
  branchStatus: number;
}

export interface BranchResponse {
  success: boolean;
  message: string;
  data: Branch[];
}

/*
 * The list endpoint has been seen returning both shapes:
 *   - { success, message, data: Branch[] }
 *   - { success, message, data: { items: Branch[] } }  (paged wrapper)
 * Normalize to always expose a flat Branch[] in data.
 */
interface RawBranchesResponse {
  success: boolean;
  message: string;
  data: Branch[] | { items?: Branch[] } | null;
}

export const getBranches = async (): Promise<BranchResponse> => {
  const response = await api.get<RawBranchesResponse>("Branchs");
  const body = response.data;
  const raw = body?.data;
  const list: Branch[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.items)
      ? raw.items
      : [];
  return {
    success: body?.success ?? true,
    message: body?.message ?? "",
    data: list,
  };
};

/* ------------------------------------------------------------------ */
/* Create / update                                                      */
/* ------------------------------------------------------------------ */

/** POST /api/Branches body — mirrors backend BranchCreateDto. */
export interface BranchCreateDto {
  
  branchName: string;
  branchAddress: string;
  branchContact: string;
  vatRegNo: string;
  /** 1 = Active, 0 = Inactive — mirrors the read model's branchStatus. */
  branchStatus: number;
}

/** PUT /api/Branches/{id} body (same shape as create). */
export type BranchUpdateDto =  BranchCreateDto ;

export interface BranchMutationResponse {
  success: boolean;
  message: string;
  data: Branch | null;
}

/** POST /api/Branches */
export const createBranch = async (
  dto: BranchCreateDto
): Promise<BranchMutationResponse> => {
  const response = await api.post<BranchMutationResponse>("Branchs", dto);
  return response.data;
};

/** PUT /api/Branches/{branchId} */
export const updateBranch = async (
  branchId: number,
  dto: BranchUpdateDto
): Promise<BranchMutationResponse> => {
  console.log("Updating branch with ID:", branchId, "and DTO:", dto);
  const response = await api.put<BranchMutationResponse>(
    `Branchs/${branchId}`,
    dto
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* GET /api/reports/branch-list — Branch List report                    */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/branch-list. */
export interface BranchListReportRow {
  branchId: number;
  branchName: string;
  branchAddress: string;
  branchContact: string;
  vatRegNo: string;
  branchStatus: string;
}

export interface BranchListReportResponse {
  success: boolean;
  message: string;
  data: BranchListReportRow[];
}

const reportText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

/** Map one raw row to the report read model (tolerant of field drift). */
const mapBranchListRow = (
  row: Record<string, unknown>
): BranchListReportRow => {
  const status = row.branchStatus ?? row.currentStatus ?? row.status;

  return {
    branchId: Number(row.branchId ?? row.id ?? 0),
    branchName: reportText(row.branchName ?? row.name),
    branchAddress: reportText(row.branchAddress ?? row.address),
    branchContact: reportText(row.branchContact ?? row.contact),
    vatRegNo: reportText(row.vatRegNo ?? row.vatNumber),
    branchStatus:
      typeof status === "number"
        ? status === 1
          ? "Active"
          : "Inactive"
        : reportText(status),
  };
};

/** GET /api/reports/branch-list — every branch for the branch report. */
export const getBranchListReport = async (): Promise<BranchListReportResponse> => {
  const response = await api.get<{
    success?: boolean;
    message?: string;
    data?:
      | Record<string, unknown>[]
      | { items?: Record<string, unknown>[] }
      | null;
  }>("reports/branch-list");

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
    data: rows.map(mapBranchListRow),
  };
};

/* ------------------------------------------------------------------ */
/* Dropdown: branches                                                    */
/* ------------------------------------------------------------------ */

/** One option of GET /api/Dropdown/branches. */
export interface BranchDropdownOption {
  value: number;
  text: string;
}

export interface BranchDropdownResponse {
  success: boolean;
  message: string;
  data: BranchDropdownOption[];
  pagination: null;
}

/**
 * GET /api/Dropdown/branches — branch options for pickers.
 * Tolerant of value being returned as string or number.
 */
export const getBranchDropdown = async (): Promise<BranchDropdownResponse> => {
  const response = await api.get<
    Omit<BranchDropdownResponse, "data"> & {
      data: (string | number | BranchDropdownOption)[] | null;
    }
  >("Dropdown/branches");

  const raw = response.data?.data ?? [];

  const options: BranchDropdownOption[] = raw
    .map((opt): BranchDropdownOption | null => {
      if (typeof opt === "string") return null;
      if (typeof opt === "number") return null;
      return {
        value: Number(opt.value),
        text: opt.text ?? "",
      };
    })
    .filter((opt): opt is BranchDropdownOption => opt !== null);

  return {
    success: response.data?.success ?? true,
    message: response.data?.message ?? "",
    data: options,
    pagination: null,
  };
};
