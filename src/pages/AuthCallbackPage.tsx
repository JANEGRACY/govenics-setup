// src/pages/AuthCallbackPage.tsx
// Exchanges single-use SSO handoff code if present, then opens Organization Setup Centre directly.

import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function AuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { establishSession, refreshUser } = useAuth();
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;
    const code = params.get("code");
    const state = params.get("state");
    const nextParam = params.get("next");
    const safeNext =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : "/";

    if (!code) {
      navigate(safeNext, { replace: true });
      return;
    }

    (async () => {
      try {
        const resp = await fetch("/api/auth/exchange-code", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, state }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.success !== false) {
          if (data.token && data.user) {
            const exp = data.expiresAt || new Date(Date.now() + 1800 * 1000).toISOString();
            establishSession(data.token, exp, data.user, data.company || null);
          } else {
            await refreshUser();
          }
          const target =
            nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
              ? nextParam
              : data.next || "/";
          navigate(target, { replace: true });
          return;
        }
      } catch {
        /* non-blocking: open Setup Centre directly */
      }
      navigate(safeNext, { replace: true });
    })();
  }, [params, navigate, establishSession, refreshUser]);

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-md p-8 max-w-md w-full text-center space-y-4">
        <img src="/logo.png" alt="GOVENICS Setup Centre" className="h-10 mx-auto" />
        <div className="w-8 h-8 border-4 border-blue-200 border-t-[#0C2D9C] rounded-full animate-spin mx-auto" />
        <h1 className="text-base font-bold text-[#0C1B3A]">
          Opening Organization Setup Centre...
        </h1>
      </div>
    </div>
  );
}
