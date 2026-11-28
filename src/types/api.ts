export type LocationStatus = "active" | "coming_soon" | "full";
export type SubscriberStatus = "active" | "pending" | "suspended";
export type InstallStatus = "pending_install" | "installed";
export type AdminRole = "super_admin" | "support" | "field_tech";

export interface PublicLocation {
  id: number;
  name: string;
  city: string;
  status: LocationStatus;
}

export interface Plan {
  id: number;
  name: string;
  speed_profile: string;
  monthly_price_kobo: number;
  install_fee_kobo: number;
}

export interface SubscribePayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  plan_id: number;
  location_id: number;
  street_address: string;
}

export interface SubscribeResponse {
  checkout_url: string;
  [key: string]: unknown;
}

export interface CustomerLoginPayload {
  email: string;
  password: string;
}

export interface CustomerLoginResponse {
  access_token: string;
  token_type: string;
  customer: {
    id: number;
    full_name: string;
    email: string;
    status: SubscriberStatus;
  };
}

export interface CustomerProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  pppoe_username: string;
  status: SubscriberStatus;
  install_status: InstallStatus;
  street_address: string | null;
  next_billing_date: string | null;
  auto_pay_enabled: boolean;
  plan_name: string | null;
  speed_profile: string | null;
  monthly_price_kobo: number | null;
  location_name: string | null;
}

export interface AutoPayResponse {
  auto_pay_enabled: boolean;
}

export interface AdminProfile {
  id: number;
  full_name: string;
  email: string;
  role: AdminRole;
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  access_token: string;
  token_type: string;
  admin?: AdminProfile;
}

export interface AdminRouter {
  id: number;
  name: string;
  ip_address: string;
  radius_secret?: string | null;
  api_port: number;
  api_username: string;
  status: string;
  last_seen?: string | null;
  created_at?: string | null;
}

export interface CreateRouterPayload {
  name: string;
  ip_address: string;
  radius_secret?: string;
  api_port?: number;
  api_username?: string;
  api_password?: string;
}

export interface AdminLocation {
  id: number;
  name: string;
  city: string;
  router_id: number | null;
  router_name?: string | null;
  status: LocationStatus;
  created_at?: string | null;
}

export interface CreateLocationPayload {
  name: string;
  city: string;
  router_id: number | null;
  status: LocationStatus;
}

export interface UpdateLocationPayload {
  name?: string;
  city?: string;
  router_id?: number | null;
  status?: LocationStatus;
}

export interface AdminSubscriber {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  pppoe_username: string;
  plan_id?: number | null;
  plan_name?: string | null;
  location_id?: number | null;
  location_name?: string | null;
  street_address?: string | null;
  status: SubscriberStatus | string;
  install_status: InstallStatus | string;
  ont_serial?: string | null;
  next_billing_date?: string | null;
  auto_pay_enabled?: boolean;
  created_at?: string | null;
}

export interface MarkInstalledPayload {
  ont_serial: string;
}

export interface SubscriberActionResponse {
  message: string;
  coa_sent: boolean;
}
