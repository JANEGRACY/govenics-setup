// src/utils/compliancePortalHandoff.ts
// Seamless SSO handoff back to GOVENICS Compliance Portal (same-tab navigation).

import { getStoredToken } from "@/context/AuthContext";

export const COMPLIANCE_PORTAL_URL = (
  import.meta.env.VITE_COMPLIANCE_PORTAL_URL ||
  (import.meta.env.DEV ? "http://localhost:8081" : "https://govenics-compliance.vercel.app")
).replace(/\/$/, "");

export const PUBLIC_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || "https://govnics-murex.vercel.app"
).replace(/\/$/, "");

export async function navigateToCompliancePortal(targetPath = "/dashboard"): Promise<void> {
  const safePath =
    targetPath && targetPath.startsWith("/") && !targetPath.startsWith("//")
      ? targetPath
      : "/dashboard";

  try {
    const token = getStoredToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const resp = await fetch("/api/auth/handoff", {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify({ targetPath: safePath }),
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok && data?.success && data.code) {
      const params = new URLSearchParams({
        code: data.code,
        state: data.state || "",
        next: safePath,
      });
      window.location.href = `${COMPLIANCE_PORTAL_URL}/auth/callback?${params.toString()}`;
      return;
    }
  } catch {
    /* fallback to direct URL below */
  }

  window.location.href = `${COMPLIANCE_PORTAL_URL}${safePath}`;
}
