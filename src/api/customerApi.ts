import api from "./axios";

/* ------------------------------------------------------------------ */
/* Types (mirror backend CustomerReadDto / CustomerCreateDto /         */
/* CustomerUpdateDto — see Swagger at /swagger/v1/swagger.json)        */
/* ------------------------------------------------------------------ */

export interface Customer {
  customerId: number;
  customerName: string;
  mobileNumber: string;
  emailAddress: string | null;
  presentAddress: string | null;
  birthMonth: number | null;
  birthDay: number | null;
  /** ISO code, e.g. "BD" */
  countryOriginCode: string | null;
  /** Full name resolved by the backend, e.g. "Bangladesh" */
  countryOriginName: string | null;
  gender: string | null;
  discount: number | null;
}

/**
 * POST /api/Customers body — mirrors backend CustomerCreateDto:
 *   customerName, mobileNumber, emailAddress, presentAddress,
 *   countryOrigin, gender, discount, birthMonth, birthDay
 */
export interface CustomerCreateDto {
  customerName: string;
  mobileNumber: string;
  emailAddress: string | null;
  presentAddress: string | null;
  countryOrigin: string | null;
  gender: string | null;
  discount: number | null;
  birthMonth: number | null;
  birthDay: number | null;
}

/** PUT /api/Customers/{id} body (same shape as create) */
export type CustomerUpdateDto = CustomerCreateDto;

/* ------------------------------------------------------------------ */
/* RegularSales: fetch customer by phone number                        */
/* ------------------------------------------------------------------ */

/** Customer payload returned by GET /api/RegularSales/customer/{phone} */
export interface RegularSaleCustomer {
  customerId: number;
  customerName: string;
  mobileNumber: string;
  emailAddress: string | null;
  presentAddress: string | null;
  discount: number | null;
}

interface RegularSaleCustomerResponse {
  success: boolean;
  message: string;
  data: RegularSaleCustomer | null;
  pagination: unknown;
}

/** GET /api/RegularSales/customer/{phone} */
export const getCustomerByPhone = async (
  phone: string
): Promise<RegularSaleCustomer | null> => {
  const response = await api.get<RegularSaleCustomerResponse>(
    `RegularSales/customer/${encodeURIComponent(phone)}`
  );

  console.log("getCustomerByPhone response:", response.data);

  if (!response.data?.success || !response.data.data) {
    return null;
  }

  return response.data.data;
};

/* ------------------------------------------------------------------ */
/* Dropdown: countries                                                 */
/* ------------------------------------------------------------------ */

export interface DropdownOption {
  value: string;
  text: string;
}

interface DropdownResponse {
  success: boolean;
  message: string;
  data: DropdownOption[];
}

/** GET /api/Dropdown/countries — value = country code, text = country name */
export const getCountries = async (): Promise<DropdownOption[]> => {
  const response = await api.get<DropdownResponse>("Dropdown/countries");
  return response.data?.data ?? [];
};

interface PagedResult<T> {
  items: T[];
  pageNumber?: number;
  totalPages?: number;
  totalCount?: number;
  hasPrevious?: boolean;
  hasNext?: boolean;
}

export interface CustomerListResponse {
  success: boolean;
  message: string;
  data: PagedResult<Customer>;
  pagination: unknown;
}

export interface CustomerMutationResponse {
  success: boolean;
  message: string;
  data: Customer | null;
}

export interface CustomerQueryParams {
  page?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: string;
  sortDescending?: boolean;
}

/* ------------------------------------------------------------------ */
/* API calls                                                           */
/* ------------------------------------------------------------------ */

/** GET /api/Customers — customer records live in response.data.items */
export const getCustomers = async (
  params: CustomerQueryParams = {}
): Promise<CustomerListResponse> => {
  const response = await api.get<CustomerListResponse>("Customers", { params });
  console.log("getCustomers response:", response.data);
  return response.data;
};

/* ------------------------------------------------------------------ */
/* GET /api/reports/customer-list — Customer List report               */
/* ------------------------------------------------------------------ */

/** One row of GET /api/reports/customer-list. */
export interface CustomerListReportRow {
  customerId: number;
  customerName: string;
  mobileNumber: string;
  emailAddress: string;
  presentAddress: string;
  gender: string;
  currentStatus: string;
}

export interface CustomerListReportResponse {
  success: boolean;
  message: string;
  data: CustomerListReportRow[];
}

const reportText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

/** Map one raw row to the report read model (tolerant of field drift). */
const mapCustomerListRow = (
  row: Record<string, unknown>
): CustomerListReportRow => ({
  customerId: Number(row.customerId ?? row.id ?? 0),
  customerName: reportText(row.customerName ?? row.name),
  mobileNumber: reportText(row.mobileNumber ?? row.mobile ?? row.phone),
  emailAddress: reportText(row.emailAddress ?? row.email),
  presentAddress: reportText(row.presentAddress ?? row.address),
  gender: reportText(row.gender),
  currentStatus: reportText(row.currentStatus ?? row.status),
});

/** GET /api/reports/customer-list — every customer for the customer report. */
export const getCustomerListReport =
  async (): Promise<CustomerListReportResponse> => {
    const response = await api.get<{
      success?: boolean;
      message?: string;
      data?:
        | Record<string, unknown>[]
        | { items?: Record<string, unknown>[] }
        | null;
    }>("reports/customer-list");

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
      data: rows.map(mapCustomerListRow),
    };
  };

/** POST /api/Customers */
export const createCustomer = async (
  dto: CustomerCreateDto
): Promise<CustomerMutationResponse> => {
  const response = await api.post<CustomerMutationResponse>("Customers", dto);
  return response.data;
};

/** PUT /api/Customers/{id} */
export const updateCustomer = async (
  customerId: number,
  dto: CustomerUpdateDto
): Promise<CustomerMutationResponse> => {
  const response = await api.put<CustomerMutationResponse>(
    `Customers/${customerId}`,
    dto
  );
  return response.data;
};
