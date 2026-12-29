import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/layout/AppShell";
import UserSwitcher from "@/components/UserSwitcher";
import DemoBadge from "@/components/DemoBadge";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CalendarDays, ClipboardCheck, LayoutDashboard } from "lucide-react";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Approvals from "./pages/Approvals";
import Calendar from "./pages/Calendar";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const logo = (
  <svg viewBox="0 0 24 24" className="size-5 text-[#31439b]" fill="currentColor" aria-hidden="true">
    <path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V2Zm13 7H4v10h16V9Zm-8.4 6.6-3-3 1.4-1.4 1.6 1.6 3.6-3.6 1.4 1.4-5 5Z" />
  </svg>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppShell
          layout="topbar"
          appName="Team Leave Planner"
          logo={logo}
          topBar={
            <div className="flex items-center gap-3">
              <DemoBadge />
              <UserSwitcher />
            </div>
          }
          nav={[
            { label: "My leave", href: "/dashboard", icon: LayoutDashboard },
            { label: "Team requests", href: "/approvals", icon: ClipboardCheck },
            { label: "Team calendar", href: "/calendar", icon: CalendarDays },
          ]}
        >
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/approvals" element={<Approvals />} />
            <Route path="/calendar" element={<Calendar />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
