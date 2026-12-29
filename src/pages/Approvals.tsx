import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { sessionUser } from "@/lib/session";
import ApprovalTable from "@/components/ApprovalTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Approvals = () => {
  const userId = sessionUser.use();
  const requests = useQuery({
    queryKey: ["team-requests", userId],
    queryFn: () => api.teamRequests(userId!),
    enabled: userId !== null,
  });

  if (!userId) {
    return <p className="px-4 py-24 text-center text-sm text-[#4a4a68]">Choose a sample user first.</p>;
  }

  if (requests.error) {
    return (
      <p className="px-4 py-24 text-center text-sm text-[#ef3733]">
        {requests.error.message}
      </p>
    );
  }

  const all = requests.data ?? [];
  const pending = all.filter((r) => r.status === "pending");
  const decided = all.filter((r) => r.status !== "pending");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0e0e2c]">Team requests</h1>
        <p className="text-sm text-[#4a4a68]">Approve or decline leave requests from your team.</p>
      </div>
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="decided">Decided ({decided.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pending">
          <ApprovalTable
            userId={userId}
            requests={pending}
            isLoading={requests.isLoading}
            showActions
            emptyMessage="Nothing to review. There are no pending requests."
          />
        </TabsContent>
        <TabsContent value="decided">
          <ApprovalTable
            userId={userId}
            requests={decided}
            isLoading={requests.isLoading}
            showActions={false}
            emptyMessage="No decided requests yet."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Approvals;
