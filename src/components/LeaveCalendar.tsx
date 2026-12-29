import type { CalendarLeave } from "@/lib/api";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface LeaveCalendarProps {
  /** The month shown, as YYYY-MM. */
  month: string;
  leaves: CalendarLeave[];
}

const pad = (n: number) => String(n).padStart(2, "0");

const LeaveCalendar = ({ month, leaves }: LeaveCalendarProps) => {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  // Monday-first offset: 0 for Monday … 6 for Sunday.
  const offset = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#4a4a68]">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, index) => {
          if (day === null) return <div key={`blank-${index}`} className="min-h-24" />;
          const date = `${year}-${pad(mon)}-${pad(day)}`;
          const onDay = leaves.filter((l) => l.start_date <= date && l.end_date >= date);
          const isWeekend = (index % 7) >= 5;
          return (
            <div
              key={date}
              className={`min-h-24 rounded-lg border p-1.5 ${isWeekend ? "bg-[#f7f8fb]" : "bg-white"}`}
            >
              <span className="text-xs font-medium text-[#0e0e2c]">{day}</span>
              <div className="mt-1 space-y-1">
                {onDay.map((l) => (
                  <div
                    key={`${l.id}-${date}`}
                    title={`${l.employee_name}: ${l.start_date} to ${l.end_date}`}
                    className="truncate rounded-md bg-[#31439b] px-1.5 py-0.5 text-[11px] font-medium text-white"
                  >
                    {l.employee_name}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LeaveCalendar;
