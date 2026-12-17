import api from './axios';

export interface User {
    userId: number;
    loginId: string;
    employeeId: string;
    employeeName: string;
    roleId: number;
    roleName: string;
    branchId: number;
    branchName: string;
}export interface userResponse {
    success: boolean;
    message: string;
    data: User[];
}

/*
 * The list endpoint has been seen returning both shapes:
 *   - { success, message, data: User[] }
 *   - { success, message, data: { items: User[] } }  (paged wrapper)
 * Normalize to always expose a flat User[] in data.
 */
interface RawUsersResponse {
    success: boolean;
    message: string;
    data: User[] | { items?: User[] } | null;
}

export const getUsers = async (): Promise<userResponse> => {
    const response = await api.get<RawUsersResponse>("ApplicationUsers");
    const body = response.data;
    const raw = body?.data;
    const list: User[] = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
    return {
        success: body?.success ?? true,
        message: body?.message ?? "",
        data: list,
    };
};

/* ------------------------------------------------------------------ */
/* GET /api/reports/application-user — Application User report         */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/application-user. */
export interface ApplicationUserReportRow {
    userId: number;
    loginId: string;
    employeeId: string;
    employeeName: string;
    createdAt: string;
    branchName: string;
    roleName: string;
    currentStatus: string;
}

export interface ApplicationUserReportResponse {
    success: boolean;
    message: string;
    data: ApplicationUserReportRow[];
}

const reportText = (value: unknown): string =>
    value === null || value === undefined ? "" : String(value);

/** Map one raw row to the report read model (tolerant of field drift). */
const mapApplicationUserRow = (
    row: Record<string, unknown>
): ApplicationUserReportRow => ({
    userId: Number(row.userId ?? row.id ?? 0),
    loginId: reportText(row.loginId),
    employeeId: reportText(row.employeeId),
    employeeName: reportText(row.employeeName ?? row.userName),
    createdAt: reportText(row.createdAt ?? row.createdTime),
    branchName: reportText(row.branchName),
    roleName: reportText(row.roleName),
    currentStatus: reportText(row.currentStatus ?? row.status),
});

/** GET /api/reports/application-user — every application user. */
export const getApplicationUserReport =
    async (): Promise<ApplicationUserReportResponse> => {
        const response = await api.get<{
            success?: boolean;
            message?: string;
            data?:
                | Record<string, unknown>[]
                | { items?: Record<string, unknown>[] }
                | null;
        }>("reports/application-user");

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
            data: rows.map(mapApplicationUserRow),
        };
    };

/* ------------------------------------------------------------------ */
/* Dropdowns                                                            */
/* ------------------------------------------------------------------ */

/** One option of a GET /api/Dropdown/* endpoint (value is sent back as string). */
export interface DropdownOption {
    value: string;
    text: string;
}

interface DropdownResponse {
    success: boolean;
    message: string;
    data: DropdownOption[];
}

/** GET /api/Dropdown/branches — value = branch ID, text = branch name */
export const getBranchOptions = async (): Promise<DropdownOption[]> => {
    const response = await api.get<DropdownResponse>("Dropdown/branches");
    //console.log("Branch Options Response:", response.data);
    return response.data?.data ?? [];
};

/** GET /api/Dropdown/application-roles — value = role ID, text = role name */
export const getRoleOptions = async (systemId: number = 6): Promise<DropdownOption[]> => {
   const response = await api.get<DropdownResponse>(`Dropdown/application-roles/${systemId}`);
    return response.data?.data ?? [];
};

/* ------------------------------------------------------------------ */
/* Create / update                                                      */
/* ------------------------------------------------------------------ */

/** POST /api/ApplicationUsers body — mirrors backend UserCreateDto. */
export interface UserCreateDto {
    loginId: string;
    employeeId: string;
    roleId: number;
    branchId: number;
    passwordHash: string;
}

/** PUT /api/ApplicationUsers/{id} body — password omitted = keep current. */
export interface UserUpdateDto {
    loginId: string;
    employeeId: string;
    roleId: number;
    branchId: number;
    passwordHash?: string;
}

export interface UserMutationResponse {
    success: boolean;
    message: string;
    data: User | null;
}

/** POST /api/ApplicationUsers */
export const createUser = async (dto: UserCreateDto): Promise<UserMutationResponse> => {
       console.log("Create User Payload:", dto);
    const response = await api.post<UserMutationResponse>("ApplicationUsers", dto);
    return response.data;
};

/** PUT /api/ApplicationUsers/{userId} */
export const updateUser = async (
    userId: number,
    dto: UserUpdateDto
): Promise<UserMutationResponse> => {
    const response = await api.put<UserMutationResponse>(
        `ApplicationUsers/${userId}`,
        dto
    );
    return response.data;
};

/* ------------------------------------------------------------------ */
/* Employee ID check                                                    */
/* ------------------------------------------------------------------ */

export interface EmployeeIdCheckResponse {
    success: boolean;
    message: string;
    data: unknown;
}

/**
 * GET /api/ApplicationUsers/check-employee-id/{employeeId}/{branchId}
 *
 * Tells whether an employee ID belongs to a user of that branch.
 */
export const checkEmployeeId = async (
    employeeId: string,
    branchId: number | string
): Promise<EmployeeIdCheckResponse> => {
    const response = await api.get<EmployeeIdCheckResponse>(
        `ApplicationUsers/check-employee-id/${encodeURIComponent(employeeId)}/${encodeURIComponent(
            String(branchId)
        )}`
    );

    return {
        success: response.data?.success ?? true,
        message: response.data?.message ?? "",
        data: response.data?.data ?? null,
    };
};
