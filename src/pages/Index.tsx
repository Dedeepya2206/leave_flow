import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { Users } from "lucide-react";

import { api } from "@/lib/api";
import { sessionUser } from "@/lib/session";
import Approvals from "@/pages/Approvals";

const Index = () => {
  const userId = sessionUser.use();
  const { data: users = [], isLoading } = useQuery({ queryKey: ["users"], queryFn: api.users });
  const user = users.find((u) => u.id === userId);

  if (!userId) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
        <Users className="size-6 text-[#31439b]" />
        <h1 className="text-2xl font-bold text-[#0e0e2c]">Who are you?</h1>
        <p className="text-sm text-[#4a4a68]">
          Choose a sample employee or manager from the list at the top right to continue.
        </p>
      </div>
    );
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

  return user.role === "manager" ? <Approvals /> : <Navigate to="/dashboard" replace />;
};

export default Index;
