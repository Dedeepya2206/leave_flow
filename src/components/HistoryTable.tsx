import type { LeaveRequest, LeaveStatus } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const statusLabel: Record<LeaveStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
};

const statusClass: Record<LeaveStatus, string> = {
  pending: "bg-[#eceff8] text-[#31439b] hover:bg-[#eceff8]",
  approved: "bg-[#31439b] text-white hover:bg-[#31439b]",
  declined: "bg-[#fdecec] text-[#ef3733] hover:bg-[#fdecec]",
};

interface HistoryTableProps {
  requests?: LeaveRequest[];
  isLoading: boolean;
  error: Error | null;
}

const HistoryTable = ({ requests, isLoading, error }: HistoryTableProps) => {
  let body;
  if (isLoading) {
    body = <p className="py-8 text-center text-sm text-[#4a4a68]">Loading your requests…</p>;
  } else if (error) {
    body = <p className="py-8 text-center text-sm text-[#ef3733]">{error.message}</p>;
  } else if (!requests?.length) {
    body = (
      <div className="py-8 text-center text-sm text-[#4a4a68]">
        You have not requested any leave yet.{" "}
        <a href="#request-form" className="font-medium text-[#31439b] underline">
          Request leave
        </a>
      </div>
    );
  } else {
    body = (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dates</TableHead>
              <TableHead className="text-right">Days</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="whitespace-nowrap">
                  {r.start_date} → {r.end_date}
                </TableCell>
                <TableCell className="text-right">{r.days}</TableCell>
                <TableCell>{r.reason}</TableCell>
                <TableCell>
                  <Badge className={statusClass[r.status]}>{statusLabel[r.status]}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg text-[#0e0e2c]">My leave history</CardTitle>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
};

export default HistoryTable;
