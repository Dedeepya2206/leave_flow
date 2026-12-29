/**
 * Browser version of the leave API, used in demo mode. Same working-day rule
 * (Mon-Fri, both ends included), same balance check and the same error text
 * as the FastAPI backend. Data is saved in localStorage via the demo store.
 */
import {
  ALLOWANCE_DAYS,
  demoRequests,
  demoUsers,
  type DemoRequest,
  type DemoUser,
} from "@/lib/demoData";
import type {
  Balance,
  CalendarLeave,
  LeaveRequest,
  NewLeaveRequest,
  SampleUser,
} from "@/lib/api";

const delay = () => new Promise((resolve) => setTimeout(resolve, 150));

const parseDate = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const isValidDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseDate(value).getTime());

/** Working days between two dates, both included, skipping Saturday and Sunday. */
export function countWorkingDays(start: string, end: string): number {
  let count = 0;
  const cursor = parseDate(start);
  const last = parseDate(end);
  while (cursor <= last) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) count += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

const findUser = (userId: number): DemoUser => {
  const user = demoUsers.find((u) => u.id === userId);
  if (!user) throw new Error("Unknown sample user. Choose one from the list.");
  return user;
};

const requireEmployee = (userId: number) => {
  const user = findUser(userId);
  if (user.role !== "employee") throw new Error("Only employees can request leave.");
  return user;
};

const requireManager = (userId: number) => {
  const user = findUser(userId);
  if (user.role !== "manager") throw new Error("Only managers can approve or decline requests.");
  return user;
};

const approvedDays = (userId: number, requests: DemoRequest[]) =>
  requests
    .filter((r) => r.user_id === userId && r.status === "approved")
    .reduce((sum, r) => sum + r.days, 0);

const toLeaveRequest = (request: DemoRequest, requests = demoRequests.get()): LeaveRequest => ({
  ...request,
  employee_name: findUser(request.user_id).name,
});

const teamIdsOf = (managerId: number) =>
  demoUsers.filter((u) => u.manager_id === managerId).map((u) => u.id);

/** Sorted newest first, matching the backend list order. */
const newestFirst = (a: DemoRequest, b: DemoRequest) => b.id - a.id;

export const demoApi = {
  users: async (): Promise<SampleUser[]> => {
    await delay();
    return demoUsers.map(({ id, name, role }) => ({ id, name, role }));
  },

  balance: async (userId: number): Promise<Balance> => {
    await delay();
    requireEmployee(userId);
    const approved = approvedDays(userId, demoRequests.get());
    return {
      allowance_days: ALLOWANCE_DAYS,
      approved_days: approved,
      remaining_days: ALLOWANCE_DAYS - approved,
    };
  },

  myRequests: async (userId: number): Promise<LeaveRequest[]> => {
    await delay();
    requireEmployee(userId);
    return demoRequests
      .get()
      .filter((r) => r.user_id === userId)
      .sort(newestFirst)
      .map((r) => toLeaveRequest(r));
  },

  submitRequest: async (userId: number, body: NewLeaveRequest): Promise<LeaveRequest> => {
    await delay();
    requireEmployee(userId);
    if (!isValidDate(body.start_date) || !isValidDate(body.end_date)) {
      throw new Error("Start and end dates are required.");
    }
    if (!body.reason.trim()) throw new Error("A reason is required.");
    if (body.end_date < body.start_date) {
      throw new Error("End date cannot be before start date.");
    }
    const days = countWorkingDays(body.start_date, body.end_date);
    if (days === 0) throw new Error("The request covers only weekend days.");

    const current = demoRequests.get();
    const remaining = ALLOWANCE_DAYS - approvedDays(userId, current);
    if (days > remaining) {
      throw new Error(`Requested ${days} days, but only ${remaining} days remain.`);
    }

    const created: DemoRequest = {
      id: Math.max(0, ...current.map((r) => r.id)) + 1,
      user_id: userId,
      start_date: body.start_date,
      end_date: body.end_date,
      days,
      reason: body.reason.trim(),
      status: "pending",
      created_at: new Date().toISOString(),
      decided_at: null,
    };
    demoRequests.set([...current, created]);
    return toLeaveRequest(created);
  },

  teamRequests: async (userId: number): Promise<LeaveRequest[]> => {
    await delay();
    const manager = requireManager(userId);
    const team = teamIdsOf(manager.id);
    return demoRequests
      .get()
      .filter((r) => team.includes(r.user_id))
      .sort(newestFirst)
      .map((r) => toLeaveRequest(r));
  },

  decide: async (
    userId: number,
    requestId: number,
    action: "approve" | "decline",
  ): Promise<LeaveRequest> => {
    await delay();
    const manager = requireManager(userId);
    const current = demoRequests.get();
    const request = current.find((r) => r.id === requestId);
    if (!request || !teamIdsOf(manager.id).includes(request.user_id)) {
      throw new Error("Request not found.");
    }
    if (request.status !== "pending") {
      throw new Error("This request has already been decided.");
    }
    if (action === "approve") {
      const remaining = ALLOWANCE_DAYS - approvedDays(request.user_id, current);
      if (request.days > remaining) {
        throw new Error(
          `Approval refused: the employee has ${remaining} days left, but the request needs ${request.days}.`,
        );
      }
    }
    const updated: DemoRequest = {
      ...request,
      status: action === "approve" ? "approved" : "declined",
      decided_at: new Date().toISOString(),
    };
    demoRequests.set(current.map((r) => (r.id === requestId ? updated : r)));
    return toLeaveRequest(updated);
  },

  calendar: async (userId: number, month: string): Promise<CalendarLeave[]> => {
    await delay();
    findUser(userId);
    const monthStart = `${month}-01`;
    const monthEnd = `${month}-31`;
    return demoRequests
      .get()
      .filter((r) => r.status === "approved" && r.end_date >= monthStart && r.start_date <= monthEnd)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .map((r) => ({
        id: r.id,
        employee_name: findUser(r.user_id).name,
        start_date: r.start_date,
        end_date: r.end_date,
        days: r.days,
      }));
  },
};
