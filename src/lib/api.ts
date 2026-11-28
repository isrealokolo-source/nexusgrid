import type {
  AdminLocation,
  AdminLoginPayload,
  AdminLoginResponse,
  AdminProfile,
  AdminRouter,
  AdminSubscriber,
  AutoPayResponse,
  CreateLocationPayload,
  CreateRouterPayload,
  CustomerLoginPayload,
  CustomerLoginResponse,
  CustomerProfile,
  MarkInstalledPayload,
  Plan,
  PublicLocation,
  SubscribePayload,
  SubscribeResponse,
  SubscriberActionResponse,
  UpdateLocationPayload,
} from "@/types/api";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://billing.nexusgrid.com.ng"
).replace(/\/+$/, "");

export const CUSTOMER_TOKEN_KEY = "ng_customer_token";
export const ADMIN_TOKEN_KEY = "ng_admin_token";

export const CUSTOMER_UNAUTH_EVENT = "ng:customer-unauthorized";
export const ADMIN_UNAUTH_EVENT = "ng:admin-unauthorized";

export type AuthScope = "none" | "customer" | "admin";

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/* -------------------------------------------------------------------------- */
/* Strict Token Isolation Helpers                                             */
/* -------------------------------------------------------------------------- */

export function getCustomerToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setCustomerToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
}

export function clearCustomerToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ADMIN_TOKEN_KEY);
}

function handleUnauthorized(scope: AuthScope): void {
  if (typeof window === "undefined") return;

  if (scope === "customer") {
    clearCustomerToken();
    window.dispatchEvent(new CustomEvent(CUSTOMER_UNAUTH_EVENT));
    if (window.location.pathname !== "/dashboard") {
      window.location.assign("/dashboard");
    }
  } else if (scope === "admin") {
    clearAdminToken();
    window.dispatchEvent(new CustomEvent(ADMIN_UNAUTH_EVENT));
    if (window.location.pathname !== "/admin") {
      window.location.assign("/admin");
    }
  }
}

/* -------------------------------------------------------------------------- */
/* FastAPI Error Parser                                                       */
/* -------------------------------------------------------------------------- */

interface PydanticValidationIssue {
  loc?: Array<string | number>;
  msg?: string;
}

function extractFastApiError(payload: unknown, fallbackStatus: number): string {
  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const detail = record.detail;

    if (typeof detail === "string" && detail.trim().length > 0) {
      return detail.trim();
    }

    if (Array.isArray(detail) && detail.length > 0) {
      const messages = detail
        .map((entry) => {
          if (typeof entry === "string") return entry;
          if (entry && typeof entry === "object") {
            const issue = entry as PydanticValidationIssue;
            const fieldPath = Array.isArray(issue.loc)
              ? issue.loc
                  .filter((part) => part !== "body" && part !== "query" && part !== "path")
                  .join(".")
              : "";
            const msg = typeof issue.msg === "string" ? issue.msg : "Invalid value";
            return fieldPath ? `${fieldPath}: ${msg}` : msg;
          }
          return null;
        })
        .filter((msg): msg is string => Boolean(msg));

      if (messages.length > 0) {
        return messages.join("; ");
      }
    }

    if (typeof record.message === "string" && record.message.trim().length > 0) {
      return record.message.trim();
    }
  }

  if (fallbackStatus === 401) {
    return "Your session has expired or credentials are invalid. Please sign in again.";
  }
  if (fallbackStatus === 403) {
    return "You do not have permission to perform this action.";
  }
  if (fallbackStatus === 404) {
    return "The requested resource was not found.";
  }
  return `Request failed with status ${fallbackStatus}.`;
}

/* -------------------------------------------------------------------------- */
/* Core Typed Fetch Wrapper                                                   */
/* -------------------------------------------------------------------------- */

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  authScope?: AuthScope;
  body?: unknown;
  parseAsText?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { authScope = "none", body, headers: customHeaders, parseAsText = false, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (
      typeof body === "string" ||
      body instanceof FormData ||
      body instanceof URLSearchParams ||
      body instanceof Blob
    ) {
      serializedBody = body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      serializedBody = JSON.stringify(body);
    }
  }

  if (authScope === "customer") {
    const token = getCustomerToken();
    if (!token) {
      handleUnauthorized("customer");
      throw new ApiError("Authentication required. Please sign in to your customer account.", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  } else if (authScope === "admin") {
    const token = getAdminToken();
    if (!token) {
      handleUnauthorized("admin");
      throw new ApiError("Authentication required. Please sign in to the NOC portal.", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body: serializedBody,
    });
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? `Unable to reach Nexusgrid API (${err.message}). Check your internet connection.`
        : "Network error while contacting Nexusgrid API.";
    throw new ApiError(message, 0);
  }

  const rawText = await response.text();
  let parsedJson: unknown = undefined;
  let isJson = false;

  if (rawText.length > 0) {
    try {
      parsedJson = JSON.parse(rawText);
      isJson = true;
    } catch {
      isJson = false;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && authScope !== "none") {
      handleUnauthorized(authScope);
    }
    const errMsg = extractFastApiError(isJson ? parsedJson : rawText, response.status);
    throw new ApiError(errMsg, response.status);
  }

  if (parseAsText) {
    if (isJson) {
      if (typeof parsedJson === "string") {
        return parsedJson as unknown as T;
      }
      if (
        parsedJson &&
        typeof parsedJson === "object" &&
        "script" in parsedJson &&
        typeof (parsedJson as { script: unknown }).script === "string"
      ) {
        return (parsedJson as { script: string }).script as unknown as T;
      }
    }
    return rawText as unknown as T;
  }

  if (response.status === 204 || rawText.length === 0) {
    return undefined as unknown as T;
  }

  if (isJson) {
    return parsedJson as T;
  }

  return rawText as unknown as T;
}

export function customerFetch<T>(
  path: string,
  options: Omit<ApiFetchOptions, "authScope"> = {}
): Promise<T> {
  return apiFetch<T>(path, { ...options, authScope: "customer" });
}

export function adminFetch<T>(
  path: string,
  options: Omit<ApiFetchOptions, "authScope"> = {}
): Promise<T> {
  return apiFetch<T>(path, { ...options, authScope: "admin" });
}

/* -------------------------------------------------------------------------- */
/* Public Endpoints                                                           */
/* -------------------------------------------------------------------------- */

export const publicApi = {
  getLocations: () => apiFetch<PublicLocation[]>("/locations", { method: "GET" }),
  getPlans: () => apiFetch<Plan[]>("/plans", { method: "GET" }),
  subscribe: (payload: SubscribePayload) =>
    apiFetch<SubscribeResponse>("/subscribe", {
      method: "POST",
      body: payload,
    }),
};

/* -------------------------------------------------------------------------- */
/* Customer Portal Endpoints                                                  */
/* -------------------------------------------------------------------------- */

export const customerApi = {
  login: async (payload: CustomerLoginPayload): Promise<CustomerLoginResponse> => {
    const res = await apiFetch<CustomerLoginResponse>("/customer/login", {
      method: "POST",
      body: payload,
      authScope: "none",
    });
    setCustomerToken(res.access_token);
    return res;
  },
  getMe: () => customerFetch<CustomerProfile>("/customer/me", { method: "GET" }),
  updateAutoPay: (enabled: boolean) =>
    customerFetch<AutoPayResponse>("/customer/auto-pay", {
      method: "PATCH",
      body: { enabled },
    }),
};

/* -------------------------------------------------------------------------- */
/* Admin NOC Endpoints                                                        */
/* -------------------------------------------------------------------------- */

export const adminApi = {
  login: async (payload: AdminLoginPayload): Promise<AdminLoginResponse> => {
    const res = await apiFetch<AdminLoginResponse>("/admin/login", {
      method: "POST",
      body: payload,
      authScope: "none",
    });
    setAdminToken(res.access_token);
    return res;
  },
  getMe: () => adminFetch<AdminProfile>("/admin/me", { method: "GET" }),

  getRouters: () => adminFetch<AdminRouter[]>("/admin/routers", { method: "GET" }),
  createRouter: (payload: CreateRouterPayload) => {
    const cleanPayload: CreateRouterPayload = {
      name: payload.name.trim(),
      ip_address: payload.ip_address.trim(),
    };
    if (payload.api_port !== undefined && Number.isFinite(payload.api_port)) {
      cleanPayload.api_port = payload.api_port;
    }
    if (payload.api_username && payload.api_username.trim().length > 0) {
      cleanPayload.api_username = payload.api_username.trim();
    }
    if (payload.radius_secret && payload.radius_secret.trim().length > 0) {
      cleanPayload.radius_secret = payload.radius_secret.trim();
    }
    if (payload.api_password && payload.api_password.trim().length > 0) {
      cleanPayload.api_password = payload.api_password.trim();
    }
    return adminFetch<AdminRouter>("/admin/routers", {
      method: "POST",
      body: cleanPayload,
    });
  },
  deleteRouter: (routerId: number) =>
    adminFetch<unknown>(`/admin/routers/${routerId}`, { method: "DELETE" }),
  getRouterScript: (routerId: number) =>
    adminFetch<string>(`/admin/routers/${routerId}/script`, {
      method: "GET",
      parseAsText: true,
      headers: { Accept: "application/json, text/plain;q=0.9, */*;q=0.8" },
    }),

  getLocations: () => adminFetch<AdminLocation[]>("/admin/locations", { method: "GET" }),
  createLocation: (payload: CreateLocationPayload) =>
    adminFetch<AdminLocation>("/admin/locations", {
      method: "POST",
      body: payload,
    }),
  updateLocation: (locationId: number, payload: UpdateLocationPayload) =>
    adminFetch<AdminLocation>(`/admin/locations/${locationId}`, {
      method: "PATCH",
      body: payload,
    }),

  getSubscribers: () => adminFetch<AdminSubscriber[]>("/admin/subscribers", { method: "GET" }),
  markInstalled: (subscriberId: number, payload: MarkInstalledPayload) =>
    adminFetch<unknown>(`/admin/subscribers/${subscriberId}/mark-installed`, {
      method: "POST",
      body: payload,
    }),
  suspendSubscriber: (subscriberId: number) =>
    adminFetch<SubscriberActionResponse>(`/admin/subscribers/${subscriberId}/suspend`, {
      method: "POST",
    }),
  reactivateSubscriber: (subscriberId: number) =>
    adminFetch<SubscriberActionResponse>(`/admin/subscribers/${subscriberId}/reactivate`, {
      method: "POST",
    }),
  kickSubscriber: (subscriberId: number) =>
    adminFetch<SubscriberActionResponse>(`/admin/subscribers/${subscriberId}/kick`, {
      method: "POST",
    }),
};
