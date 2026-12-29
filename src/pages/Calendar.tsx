import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { api } from "@/lib/api";
import { sessionUser } from "@/lib/session";
import LeaveCalendar from "@/components/LeaveCalendar";
import { Button } from "@/components/ui/button";

const monthLabel = (month: string) => {
  const [year, mon] = month.split("-").map(Number);
  return new Date(Date.UTC(year, mon - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const shiftMonth = (month: string, delta: number) => {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

const currentMonth = () => new Date().toISOString().slice(0, 7);

const Calendar = () => {
  const userId = sessionUser.use();
  const [month, setMonth] = useState(currentMonth);
  const leaves = useQuery({
    queryKey: ["calendar", userId, month],
    queryFn: () => api.calendar(userId!, month),
    enabled: userId !== null,
  });

  if (!userId) {
    return <p className="px-4 py-24 text-center text-sm text-[#4a4a68]">Choose a sample user first.</p>;
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0e0e2c]">Team calendar</h1>
          <p className="text-sm text-[#4a4a68]">Approved leave only.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft className="size-4" />
          </Button>
          <span className="w-40 text-center font-medium text-[#0e0e2c]">{monthLabel(month)}</span>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {leaves.error ? (
        <p className="py-12 text-center text-sm text-[#ef3733]">{leaves.error.message}</p>
      ) : leaves.isLoading ? (
        <p className="py-12 text-center text-sm text-[#4a4a68]">Loading leave…</p>
      ) : (
        <>
          {leaves.data?.length === 0 && (
            <p className="text-center text-sm text-[#4a4a68]">No approved leave in this month.</p>
          )}
          <LeaveCalendar month={month} leaves={leaves.data ?? []} />
        </>
      )}
    </div>
  );
};

export default Calendar;
