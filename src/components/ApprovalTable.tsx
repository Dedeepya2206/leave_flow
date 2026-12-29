import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api, type LeaveRequest, type LeaveStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

interface ApprovalTableProps {
  userId: number;
  requests: LeaveRequest[];
  isLoading: boolean;
  showActions: boolean;
  emptyMessage: string;
}

const ApprovalTable = ({ userId, requests, isLoading, showActions, emptyMessage }: ApprovalTableProps) => {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const decide = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "approve" | "decline" }) =>
      api.decide(userId, id, action),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["team-requests", userId] });
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-[#4a4a68]">Loading requests…</p>;
  }

  if (!requests.length) {
    return <p className="py-8 text-center text-sm text-[#4a4a68]">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-[#ef3733]">
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead className="text-right">Days</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              {showActions && <TableHead className="text-right">Decision</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.employee_name}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {r.start_date} → {r.end_date}
                </TableCell>
                <TableCell className="text-right">{r.days}</TableCell>
                <TableCell>{r.reason}</TableCell>
                <TableCell>
                  <Badge className={statusClass[r.status]}>{statusLabel[r.status]}</Badge>
                </TableCell>
                {showActions && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        disabled={decide.isPending}
                        onClick={() => decide.mutate({ id: r.id, action: "approve" })}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={decide.isPending}
                        onClick={() => decide.mutate({ id: r.id, action: "decline" })}
                      >
                        Decline
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ApprovalTable;
