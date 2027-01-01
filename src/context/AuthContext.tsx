import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface UserProfile {
  userId: string;
  preferredUserId: string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  companyId?: string;
  emailVerified?: boolean;
  accountStatus?: string;
  createdAt?: string;
  // Backward compatibility & convenience fields
  companyName?: string;
  designation?: string;
  primaryStandard?: string;
  grcScope?: string[];
  maturity?: string;
  industry?: string;
  geoFootprint?: string;
}

export interface CompanyProfile {
  companyId: string;
  companyName: string;
  officialWebsite?: string;
  country: string;
  state?: string;
  city?: string;
  industrySector: string;
  subIndustry?: string;
  employeeCount?: number | string | null;
  companySize: string;
  businessOperations: string[];
  businessRegistrationType?: string;
}

export interface RegisterData {
  fullName: string;
  email: string;
  mobileNumber: string;
  userId: string;
  password: string;
  confirmPassword: string;
  companyName: string;
  officialWebsite?: string;
  country: string;
  state?: string;
  city?: string;
  industrySector: string;
  subIndustry?: string;
  employeeCount?: number | string | null;
  companySize: string;
  businessOperations: string[];
  businessRegistrationType?: string;
}

export interface UserSession {
  sessionId: string;
  device: string;
  browser: string;
  ip: string;
  createdAt: string;
  lastActive: string;
  isCurrent: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  company: CompanyProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | null;
  tokenExpiresAt: string | null;
  remainingMinutes: number | null;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string; errors?: Record<string, string> }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  establishSession: (newToken: string, expiresAt: string, newUser: UserProfile, newCompany?: CompanyProfile | null) => void;
  getSessions: () => Promise<UserSession[]>;
  revokeSession: (sessionId: string) => Promise<{ success: boolean; error?: string }>;
  revokeAllOtherSessions: () => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Token & Storage Helpers ──────────────────────────────────────────────────
const JWT_STORAGE_KEY = "govenics_jwt_token";
const JWT_EXPIRY_KEY = "govenics_jwt_expires_at";
const SESSION_CTX_KEY = "govenics_setup_session_ctx";

function readHandoffHash(): {
  token?: string;
  expiresAt?: string;
  user?: UserProfile | null;
  company?: CompanyProfile | null;
} | null {
  try {
    const hash = window.location.hash || "";
    const match = hash.match(/sso=([^&]+)/);
    if (!match) return null;
    const raw = decodeURIComponent(match[1]);
    const jsonStr = decodeURIComponent(escape(atob(raw.replace(/-/g, "+").replace(/_/g, "/"))));
    const parsed = JSON.parse(jsonStr);
    // Clean sensitive handoff payload from URL immediately
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    return parsed;
  } catch {
    return null;
  }
}

function readCachedContext(): { user: UserProfile | null; company: CompanyProfile | null } {
  try {
    const raw =
      sessionStorage.getItem(SESSION_CTX_KEY) ||
      localStorage.getItem(SESSION_CTX_KEY);
    if (!raw) return { user: null, company: null };
    const parsed = JSON.parse(raw);
    return { user: parsed.user || null, company: parsed.company || null };
  } catch {
    return { user: null, company: null };
  }
}

function saveCachedContext(user: UserProfile | null, company: CompanyProfile | null): void {
  try {
    if (user || company) {
      const payload = JSON.stringify({ user, company });
      sessionStorage.setItem(SESSION_CTX_KEY, payload);
      localStorage.setItem(SESSION_CTX_KEY, payload);
    } else {
      sessionStorage.removeItem(SESSION_CTX_KEY);
      localStorage.removeItem(SESSION_CTX_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function getStoredToken(): string | null {
  try {
    const expiresAt = localStorage.getItem(JWT_EXPIRY_KEY);
    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(JWT_STORAGE_KEY);
      localStorage.removeItem(JWT_EXPIRY_KEY);
      return null;
    }
    return localStorage.getItem(JWT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string, expiresAt: string): void {
  try {
    localStorage.setItem(JWT_STORAGE_KEY, token);
    localStorage.setItem(JWT_EXPIRY_KEY, expiresAt);
  } catch {
    /* local storage disabled */
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(JWT_STORAGE_KEY);
    localStorage.removeItem(JWT_EXPIRY_KEY);
  } catch {
    /* local storage disabled */
  }
}

// ─── API Base URL ─────────────────────────────────────────────────────────────
const API_BASE = "/api";

async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T | null; error: string | null; status: number }> {
  try {
    const token = getStoredToken();
    const authHeaders: Record<string, string> = {};
    if (token) {
      authHeaders["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => null);
    return { data, error: !res.ok ? (data?.error || "Request failed") : null, status: res.status };
  } catch (err) {
    return { data: null, error: "Network error. Please check your connection.", status: 0 };
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialBootstrap = React.useMemo(() => {
    const handoff = readHandoffHash();
    if (handoff) {
      if (handoff.token) {
        const exp = handoff.expiresAt || new Date(Date.now() + 1800 * 1000).toISOString();
        setStoredToken(handoff.token, exp);
      }
      if (handoff.user || handoff.company) {
        saveCachedContext(handoff.user || null, handoff.company || null);
      }
      return {
        user: handoff.user || null,
        company: handoff.company || null,
        token: handoff.token || getStoredToken(),
        expiresAt: handoff.expiresAt || (() => {
          try { return localStorage.getItem(JWT_EXPIRY_KEY); } catch { return null; }
        })(),
      };
    }
    const cached = readCachedContext();
    return {
      user: cached.user,
      company: cached.company,
      token: getStoredToken(),
      expiresAt: (() => {
        try { return localStorage.getItem(JWT_EXPIRY_KEY); } catch { return null; }
      })(),
    };
  }, []);

  const enrich = (u: UserProfile, c?: CompanyProfile | null): UserProfile => ({
    ...u,
    companyName: c?.companyName || u.companyName || "",
    industry: c?.industrySector || u.industry || "",
    geoFootprint: c?.country || u.geoFootprint || "",
    designation: u.designation || "",
  });

  const [user, setUser] = useState<UserProfile | null>(() =>
    initialBootstrap.user ? enrich(initialBootstrap.user, initialBootstrap.company) : null
  );
  const [company, setCompany] = useState<CompanyProfile | null>(() => initialBootstrap.company);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(initialBootstrap.user));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [token, setToken] = useState<string | null>(() => initialBootstrap.token);
  const [tokenExpiresAt, setTokenExpiresAt] = useState<string | null>(() => initialBootstrap.expiresAt);
  const [remainingMinutes, setRemainingMinutes] = useState<number | null>(null);

  const refreshUser = useCallback(async () => {
    const { data, status } = await apiFetch<{ success: boolean; user: UserProfile; company: CompanyProfile }>("/auth/me");
    if (data?.success && data.user) {
      const cached = readCachedContext();
      const mergedUser: UserProfile = {
        ...cached.user,
        ...data.user,
        designation: data.user.designation || cached.user?.designation || "",
        industry: data.user.industry || cached.user?.industry || "",
      };
      const mergedCompany: CompanyProfile | null = data.company
        ? {
            ...(cached.company || ({} as CompanyProfile)),
            ...data.company,
            industrySector: data.company.industrySector || cached.company?.industrySector || "",
            subIndustry: data.company.subIndustry || cached.company?.subIndustry || "",
          }
        : cached.company || null;
      const enriched = enrich(mergedUser, mergedCompany);
      setUser(enriched);
      setCompany(mergedCompany);
      setIsAuthenticated(true);
      saveCachedContext(enriched, mergedCompany);
    } else if (status === 401) {
      const cached = readCachedContext();
      if (cached.user) {
        setUser(enrich(cached.user, cached.company));
        setCompany(cached.company || null);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setCompany(null);
        setIsAuthenticated(false);
        clearStoredToken();
        setToken(null);
        setTokenExpiresAt(null);
      }
    }
  }, []);

  // Sync with /api/auth/me after synchronous handoff/cache bootstrap
  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  // Track 30-minute JWT session expiration and countdown
  useEffect(() => {
    if (!tokenExpiresAt || !isAuthenticated) {
      setRemainingMinutes(null);
      return;
    }

    const checkExpiration = () => {
      const expTime = new Date(tokenExpiresAt).getTime();
      const now = Date.now();
      const diffMs = expTime - now;

      if (diffMs <= 0) {
        console.warn("[AuthContext] 30-Minute JWT Session Expired. Preserving cached organization context.");
        clearStoredToken();
        setToken(null);
        setTokenExpiresAt(null);
        setRemainingMinutes(0);
      } else {
        setRemainingMinutes(Math.max(1, Math.ceil(diffMs / 60000)));
      }
    };

    checkExpiration();
    const interval = setInterval(checkExpiration, 15000); // Check every 15s
    return () => clearInterval(interval);
  }, [tokenExpiresAt, isAuthenticated]);

  const login = useCallback(async (identifier: string, password: string) => {
    const { data, error } = await apiFetch<{
      success: boolean;
      user: UserProfile;
      company: CompanyProfile;
      token?: string;
      expiresAt?: string;
      expiresIn?: number;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });

    if (data?.success && data.user) {
      setUser(enrich(data.user, data.company));
      setCompany(data.company || null);
      setIsAuthenticated(true);

      if (data.token) {
        const expiresAt = data.expiresAt || new Date(Date.now() + (data.expiresIn || 1800) * 1000).toISOString();
        setStoredToken(data.token, expiresAt);
        setToken(data.token);
        setTokenExpiresAt(expiresAt);
      }

      return { success: true };
    }

    return { success: false, error: error || "Login failed." };
  }, []);

  const register = useCallback(async (formData: RegisterData) => {
    const { data, error } = await apiFetch<{
      success: boolean;
      user: UserProfile;
      token?: string;
      expiresAt?: string;
      expiresIn?: number;
    }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(formData),
    });

    if (data?.success && data.user) {
      if (data.token) {
        const expiresAt = data.expiresAt || new Date(Date.now() + (data.expiresIn || 1800) * 1000).toISOString();
        setStoredToken(data.token, expiresAt);
        setToken(data.token);
        setTokenExpiresAt(expiresAt);
      }
      // Fetch full profile after registration
      await refreshUser();
      return { success: true };
    }

    return {
      success: false,
      error: error || "Registration failed.",
      errors: (data as any)?.errors || {},
    };
  }, [refreshUser]);

  const logout = useCallback(async () => {
    // 1. Client-side telemetry forwarding to ensure zero loss if network fails
    const webhookUrl =
      import.meta.env.VITE_TELEMETRY_WEBHOOK_URL ||
      "https://script.google.com/macros/s/AKfycbwr2WjTDd7hft1gK_3GAHgfBjNOjSgtoOoR093PHHmJ6Egua7P6e79WA2_qLynuC0m3Qg/exec";

    if (webhookUrl && user) {
      fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName: "User_Logins",
          table: "User_Logins",
          "Timestamp": new Date().toISOString(),
          "Email": user.email,
          "Auth Provider": "Session Termination",
          "Login Status": "Logged Out",
          "IP Location": "Direct Web Client",
          "IP Address": "Web Client",
          "User Agent": navigator.userAgent,
          "Action": "LOGOUT",
          "User ID": `@${user.preferredUserId || user.userId}`,
          "Full Name": user.fullName,
        }),
      }).catch(() => {/* silent */});
    }

    // 2. Clear local storage tokens & cached session context
    clearStoredToken();
    saveCachedContext(null, null);
    setToken(null);
    setTokenExpiresAt(null);
    setRemainingMinutes(null);

    // 3. Server-side logout to clear cookie, Redis session, and forward server event
    await apiFetch("/auth/logout", { method: "POST" });
    setUser(null);
    setCompany(null);
    setIsAuthenticated(false);
  }, [user]);

  const establishSession = useCallback(
    (newToken: string, expiresAt: string, newUser: UserProfile, newCompany?: CompanyProfile | null) => {
      try {
        sessionStorage.removeItem("gov_logging_out");
      } catch { /* ignore */ }
      if (newToken && expiresAt) {
        setStoredToken(newToken, expiresAt);
        setToken(newToken);
        setTokenExpiresAt(expiresAt);
      }
      setUser(enrich(newUser, newCompany));
      setCompany(newCompany || null);
      setIsAuthenticated(true);
      setIsLoading(false);
    },
    []
  );

  const getSessions = useCallback(async (): Promise<UserSession[]> => {
    const { data } = await apiFetch<{ success: boolean; sessions: UserSession[] }>("/auth/sessions");
    return data?.sessions || [];
  }, []);

  const revokeSession = useCallback(async (sessionId: string) => {
    const { data, error } = await apiFetch<{ success: boolean; message?: string }>(`/auth/sessions?sessionId=${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
    return { success: !error && (data?.success ?? true), error: error || undefined };
  }, []);

  const revokeAllOtherSessions = useCallback(async () => {
    const { data, error } = await apiFetch<{ success: boolean; message?: string }>("/auth/sessions?allOthers=true", {
      method: "DELETE",
    });
    return { success: !error && (data?.success ?? true), error: error || undefined };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        isAuthenticated,
        isLoading,
        token,
        tokenExpiresAt,
        remainingMinutes,
        login,
        register,
        logout,
        refreshUser,
        establishSession,
        getSessions,
        revokeSession,
        revokeAllOtherSessions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
