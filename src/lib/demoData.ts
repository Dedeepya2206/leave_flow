/**
 * Demo data: 2 managers and 6 employees, each with a 20-day yearly allowance,
 * and starting leave requests. Kept in the browser so every change survives a
 * refresh. Used when the backend is unreachable or VITE_DEMO_MODE is true.
 */
import { createStore } from "@/lib/store";

export type Role = "employee" | "manager";
export type LeaveStatus = "pending" | "approved" | "declined";

export interface DemoUser {
  id: number;
  name: string;
  role: Role;
  manager_id: number | null;
}

export interface DemoRequest {
  id: number;
  user_id: number;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  created_at: string;
  decided_at: string | null;
}

export const ALLOWANCE_DAYS = 20;

export const demoUsers: DemoUser[] = [
  { id: 1, name: "Maria Lopez", role: "manager", manager_id: null },
  { id: 2, name: "David Chen", role: "manager", manager_id: null },
  { id: 3, name: "Aisha Khan", role: "employee", manager_id: 1 },
  { id: 4, name: "Tom Becker", role: "employee", manager_id: 1 },
  { id: 5, name: "Priya Nair", role: "employee", manager_id: 1 },
  { id: 6, name: "Lucas Silva", role: "employee", manager_id: 2 },
  { id: 7, name: "Emma Wilson", role: "employee", manager_id: 2 },
  { id: 8, name: "Kenji Sato", role: "employee", manager_id: 2 },
];

export const demoRequests = createStore<DemoRequest[]>("demo-requests", () => [
  { id: 1, user_id: 3, start_date: "2025-03-10", end_date: "2025-03-14", days: 5, reason: "Family trip", status: "approved", created_at: "2025-02-20T09:00:00Z", decided_at: "2025-02-21T10:00:00Z" },
  { id: 2, user_id: 4, start_date: "2025-03-17", end_date: "2025-03-18", days: 2, reason: "Dental appointment", status: "approved", created_at: "2025-03-01T09:00:00Z", decided_at: "2025-03-02T11:00:00Z" },
  { id: 3, user_id: 5, start_date: "2025-04-07", end_date: "2025-04-11", days: 5, reason: "Spring break with kids", status: "pending", created_at: "2025-03-20T08:30:00Z", decided_at: null },
  { id: 4, user_id: 6, start_date: "2025-03-24", end_date: "2025-03-28", days: 5, reason: "Wedding abroad", status: "approved", created_at: "2025-03-05T14:00:00Z", decided_at: "2025-03-06T09:00:00Z" },
  { id: 5, user_id: 7, start_date: "2025-04-21", end_date: "2025-04-25", days: 5, reason: "Conference week off", status: "declined", created_at: "2025-04-01T10:00:00Z", decided_at: "2025-04-02T15:00:00Z" },
  { id: 6, user_id: 8, start_date: "2025-05-05", end_date: "2025-05-09", days: 5, reason: "Golden week holiday", status: "pending", created_at: "2025-04-10T07:45:00Z", decided_at: null },
  { id: 7, user_id: 3, start_date: "2025-05-26", end_date: "2025-05-30", days: 5, reason: "Visiting parents", status: "pending", created_at: "2025-04-15T12:00:00Z", decided_at: null },
  { id: 8, user_id: 6, start_date: "2025-06-02", end_date: "2025-06-06", days: 5, reason: "Moving house", status: "pending", created_at: "2025-04-18T16:20:00Z", decided_at: null },
]);
