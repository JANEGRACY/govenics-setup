// src/components/layout/SetupLayout.tsx
// Standalone executive shell for GOVENICS Organization Setup Centre.

import { useState, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  navigateToCompliancePortal,
  PUBLIC_SITE_URL,
} from "@/utils/compliancePortalHandoff";
import {
  ArrowLeft,
  Clock,
  LogOut,
  Settings2,
} from "lucide-react";

interface SetupLayoutProps {
  children: ReactNode;
}

export function SetupLayout({ children }: SetupLayoutProps) {
  const { user, company, remainingMinutes, logout } = useAuth();
  const [returning, setReturning] = useState(false);

  const handleBackToCompliance = async () => {
    setReturning(true);
    await navigateToCompliancePortal("/dashboard");
  };

  const handleLogout = async () => {
    try {
      sessionStorage.setItem("gov_logging_out", "1");
    } catch {
      /* ignore */
    }
    await logout();
    window.location.replace(`${PUBLIC_SITE_URL}/`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-[#0C1B3A]">
      {/* Executive Standalone Topbar */}
      <header className="grc-topbar sticky top-0 z-40 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0C1B3A] via-[#102D78] to-[#2457D6] p-1.5 shadow-sm flex items-center justify-center shrink-0">
            <img
              src="/logo.png"
              alt="GOVENICS"
              className="h-full w-auto object-contain brightness-0 invert"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-black tracking-tight text-[#0C1B3A] font-heading truncate">
                GOVENICS
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-[#EAF1FF] text-[#102D78] border border-blue-200">
                <Settings2 className="w-3 h-3 text-[#2457D6]" />
                Setup Centre
              </span>
            </div>
            <div className="text-[11px] text-slate-500 truncate flex items-center gap-1.5">
              <span className="font-semibold text-[#2457D6]">
                {company?.companyName || user?.companyName || "GOVENICS Enterprise"}
              </span>
              <span>•</span>
              <span>
                {company?.industrySector || user?.industry || "Enterprise GRC"} ({company?.country || user?.geoFootprint || "India"})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            disabled={returning}
            onClick={handleBackToCompliance}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C1B3A] hover:bg-[#102D78] text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-60"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{returning ? "Opening Portal..." : "Back to Compliance Portal"}</span>
          </button>

          {user && (
            <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-slate-200/80 text-xs">
              <div className="relative">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0C2D9C] to-[#2563EB] text-white font-bold flex items-center justify-center text-[11px] shadow-xs">
                  {user.fullName?.slice(0, 2).toUpperCase() || "GR"}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>
              <div className="leading-tight">
                <div className="font-bold text-[#0C1B3A] flex items-center gap-1.5">
                  <span>{user.fullName}</span>
                  {remainingMinutes !== null && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-50 text-[#102D78] border border-blue-100 text-[10px] font-bold tabular-nums">
                      <Clock className="w-2.5 h-2.5" />
                      {remainingMinutes}m
                    </span>
                  )}
                </div>
                {user.designation && (
                  <div className="text-[10px] font-medium text-slate-500">
                    {user.designation}
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-all shadow-2xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Log Out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="grc-main flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1520px] w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
