/**
 * Calls to the FastAPI backend, or to the browser demo when the backend is
 * unreachable. The signed-in sample user is sent as X-User-Id.
 */
import { demoApi } from "@/lib/demoApi";

export type Role = "employee" | "manager";
export type LeaveStatus = "pending" | "approved" | "declined";

export interface SampleUser {
  id: number;
  name: string;
  role: Role;
}

export interface Balance {
  allowance_days: number;
  approved_days: number;
  remaining_days: number;
}

export interface LeaveRequest {
  id: number;
  user_id: number;
  employee_name: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  created_at: string | null;
  decided_at: string | null;
}

export interface CalendarLeave {
  id: number;
  employee_name: string;
  start_date: string;
  end_date: string;
  days: number;
}

export interface NewLeaveRequest {
  start_date: string;
  end_date: string;
  reason: string;
}

async function call<T>(
  path: string,
  options: RequestInit = {},
  userId?: number | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (userId) headers.set("X-User-Id", String(userId));
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string" ? detail : "Something went wrong. Please try again.",
    );
  }
  return data as T;
}

const realApi = {
  users: () => call<SampleUser[]>("/api/users"),
  balance: (userId: number) => call<Balance>("/api/me/balance", {}, userId),
  myRequests: (userId: number) => call<LeaveRequest[]>("/api/me/requests", {}, userId),
  submitRequest: (userId: number, body: NewLeaveRequest) =>
    call<LeaveRequest>(
      "/api/me/requests",
      { method: "POST", body: JSON.stringify(body) },
      userId,
    ),
  teamRequests: (userId: number) => call<LeaveRequest[]>("/api/team/requests", {}, userId),
  decide: (userId: number, requestId: number, action: "approve" | "decline") =>
    call<LeaveRequest>(
      `/api/requests/${requestId}/decision`,
      { method: "POST", body: JSON.stringify({ action }) },
      userId,
    ),
  calendar: (userId: number, month: string) =>
    call<CalendarLeave[]>(`/api/calendar?month=${month}`, {}, userId),
};

/**
 * Demo mode is on unless VITE_DEMO_MODE is set to "false" (for running against
 * the FastAPI backend). Probing the backend first would send a failed request
 * on every visit, so the choice is made from configuration instead.
 */
const isDemoMode = async () => import.meta.env.VITE_DEMO_MODE !== "false";

export const demoModeEnabled = () => isDemoMode();

export const api = {
  users: async () => ((await isDemoMode()) ? demoApi.users() : realApi.users()),
  balance: async (userId: number) =>
    (await isDemoMode()) ? demoApi.balance(userId) : realApi.balance(userId),
  myRequests: async (userId: number) =>
    (await isDemoMode()) ? demoApi.myRequests(userId) : realApi.myRequests(userId),
  submitRequest: async (userId: number, body: NewLeaveRequest) =>
    (await isDemoMode())
      ? demoApi.submitRequest(userId, body)
      : realApi.submitRequest(userId, body),
  teamRequests: async (userId: number) =>
    (await isDemoMode()) ? demoApi.teamRequests(userId) : realApi.teamRequests(userId),
  decide: async (userId: number, requestId: number, action: "approve" | "decline") =>
    (await isDemoMode())
      ? demoApi.decide(userId, requestId, action)
      : realApi.decide(userId, requestId, action),
  calendar: async (userId: number, month: string) =>
    (await isDemoMode())
      ? demoApi.calendar(userId, month)
      : realApi.calendar(userId, month),
};
