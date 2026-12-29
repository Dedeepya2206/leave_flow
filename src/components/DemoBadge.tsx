/** Header indicator shown while the app runs on its browser demo data. */
import { useQuery } from "@tanstack/react-query";

import { demoModeEnabled } from "@/lib/api";

const DemoBadge = () => {
  const { data: isDemo } = useQuery({ queryKey: ["demo-mode"], queryFn: demoModeEnabled });
  if (!isDemo) return null;

  return (
    <span className="rounded-full border border-[#31439b]/30 bg-[#eceff8] px-3 py-1 text-xs font-medium text-[#31439b]">
      Demo mode
    </span>
  );
};

export default DemoBadge;
