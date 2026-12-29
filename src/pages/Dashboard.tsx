import { useQuery } from "@tanstack/react-query";

import { api, type SampleUser } from "@/lib/api";
import { sessionUser } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import RequestForm from "@/components/RequestForm";
import HistoryTable from "@/components/HistoryTable";

const Dashboard = () => {
  const userId = sessionUser.use();
  const { data: users = [], isLoading } = useQuery({ queryKey: ["users"], queryFn: api.users });
  const user = users.find((u) => u.id === userId);

  if (!userId) {
    return <p className="px-4 py-24 text-center text-sm text-[#4a4a68]">Choose a sample user first.</p>;
  }
  if (isLoading) {
    return <p className="px-4 py-24 text-center text-sm text-[#4a4a68]">Loading…</p>;
  }
  if (!user) {
    return (
      <p className="px-4 py-24 text-center text-sm text-[#4a4a68]">
        That sample user could not be found. Choose another one at the top right.
      </p>
    );
  }
  if (user.role === "manager") {
    return (
      <p className="px-4 py-24 text-center text-sm text-[#4a4a68]">
        Managers review team requests from the Team requests page.
      </p>
    );
  }
  return <EmployeeDashboard user={user} />;
};

const EmployeeDashboard = ({ user }: { user: SampleUser }) => {
  const balance = useQuery({
    queryKey: ["balance", user.id],
    queryFn: () => api.balance(user.id),
  });
  const requests = useQuery({
    queryKey: ["my-requests", user.id],
    queryFn: () => api.myRequests(user.id),
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-sm text-[#4a4a68]">Welcome back</p>
        <h1 className="text-2xl font-bold text-[#0e0e2c]">{user.name}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[#4a4a68]">Remaining days</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#31439b]">
              {balance.data ? balance.data.remaining_days : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[#4a4a68]">Yearly allowance</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#0e0e2c]">
              {balance.data ? balance.data.allowance_days : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[#4a4a68]">Approved days taken</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#0e0e2c]">
              {balance.data ? balance.data.approved_days : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <RequestForm userId={user.id} />
        <HistoryTable
          requests={requests.data}
          isLoading={requests.isLoading}
          error={requests.error}
        />
      </div>
    </div>
  );
};

export default Dashboard;
