import { useQuery } from "@tanstack/react-query";
import { User } from "lucide-react";

import { api } from "@/lib/api";
import { sessionUser } from "@/lib/session";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Demo switcher: pick a sample employee or manager. No password. */
const UserSwitcher = () => {
  const userId = sessionUser.use();
  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: api.users });

  return (
    <div className="flex items-center gap-2">
      <User className="hidden size-4 text-muted-foreground sm:block" />
      <Select
        value={userId ? String(userId) : undefined}
        onValueChange={(value) => sessionUser.set(Number(value))}
      >
        <SelectTrigger className="h-9 w-[200px]" aria-label="Sample user">
          <SelectValue placeholder="Choose a sample user" />
        </SelectTrigger>
        <SelectContent>
          {users.map((user) => (
            <SelectItem key={user.id} value={String(user.id)}>
              {user.name} ({user.role === "manager" ? "Manager" : "Employee"})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default UserSwitcher;
