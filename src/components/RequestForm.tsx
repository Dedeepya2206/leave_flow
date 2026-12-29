import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RequestFormProps {
  userId: number;
}

type Errors = Partial<Record<"start_date" | "end_date" | "reason" | "form", string>>;

const RequestForm = ({ userId }: RequestFormProps) => {
  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const submit = useMutation({
    mutationFn: () =>
      api.submitRequest(userId, { start_date: startDate, end_date: endDate, reason: reason.trim() }),
    onSuccess: () => {
      setStartDate("");
      setEndDate("");
      setReason("");
      setErrors({});
      queryClient.invalidateQueries({ queryKey: ["my-requests", userId] });
      queryClient.invalidateQueries({ queryKey: ["balance", userId] });
    },
    onError: (error: Error) => setErrors({ form: error.message }),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!startDate) next.start_date = "Start date is required.";
    if (!endDate) next.end_date = "End date is required.";
    if (startDate && endDate && endDate < startDate) {
      next.end_date = "End date cannot be before the start date.";
    }
    if (!reason.trim()) next.reason = "A reason is required.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    submit.mutate();
  };

  return (
    <Card id="request-form" className="h-fit">
      <CardHeader>
        <CardTitle className="text-lg text-[#0e0e2c]">Request leave</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="start-date">Start date</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-invalid={Boolean(errors.start_date)}
            />
            {errors.start_date && <p className="text-sm text-[#ef3733]">{errors.start_date}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="end-date">End date</Label>
            <Input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-invalid={Boolean(errors.end_date)}
            />
            {errors.end_date && <p className="text-sm text-[#ef3733]">{errors.end_date}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Input
              id="reason"
              placeholder="e.g. Family holiday"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={Boolean(errors.reason)}
            />
            {errors.reason && <p className="text-sm text-[#ef3733]">{errors.reason}</p>}
          </div>
          {errors.form && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-[#ef3733]">
              {errors.form}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submit.isPending}>
            {submit.isPending ? "Submitting…" : "Submit request"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default RequestForm;
