// src/App.tsx
// Standalone GOVENICS Organization Setup Centre App — Direct access (no separate sign-in page)

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import AuthCallbackPage from "@/pages/AuthCallbackPage";
import OrganizationSetupCentrePage from "@/pages/OrganizationSetupCentrePage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/" element={<OrganizationSetupCentrePage />} />
          <Route path="/grc/setup" element={<OrganizationSetupCentrePage />} />
          <Route path="/grc/setup/:stepKey" element={<OrganizationSetupCentrePage />} />
          <Route path="/:stepKey" element={<OrganizationSetupCentrePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
