// src/App.tsx
// Standalone GOVENICS Organization Setup Centre App

import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import AuthCallbackPage from "@/pages/AuthCallbackPage";
import OrganizationSetupCentrePage from "@/pages/OrganizationSetupCentrePage";
import { PUBLIC_SITE_URL } from "@/utils/compliancePortalHandoff";

function ExternalLoginRedirect() {
  useEffect(() => {
    window.location.replace(`${PUBLIC_SITE_URL}/login`);
  }, []);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<ExternalLoginRedirect />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <OrganizationSetupCentrePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/setup"
            element={
              <ProtectedRoute>
                <OrganizationSetupCentrePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/setup/:stepKey"
            element={
              <ProtectedRoute>
                <OrganizationSetupCentrePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/:stepKey"
            element={
              <ProtectedRoute>
                <OrganizationSetupCentrePage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
