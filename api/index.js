// Central Serverless API Gateway for GOVENICS Organization Setup Centre
// Handles auth session handoff and Organization Setup Centre persistence endpoints.

import authMe from "./_handlers/auth/me.js";
import authLogout from "./_handlers/auth/logout.js";
import authSessions from "./_handlers/auth/sessions.js";
import authExchangeCode from "./_handlers/auth/exchange-code.js";
import authHandoff from "./_handlers/auth/handoff.js";
import organizationSetup from "./_handlers/setup/organization-setup.js";
import setupDataSources from "./_handlers/setup/data-sources.js";

const exactRoutes = {
  "/api/auth/me": authMe,
  "/api/auth/logout": authLogout,
  "/api/auth/sessions": authSessions,
  "/api/auth/exchange-code": authExchangeCode,
  "/api/auth/handoff": authHandoff,
  "/api/setup/state": organizationSetup,
  "/api/setup/activate-discovery": organizationSetup,
  "/api/setup/data-sources": setupDataSources,
};

export default async function handler(req, res) {
  const rawUrl = req.url || "";
  const pathname = rawUrl.split("?")[0].replace(/\/+$/, "") || "/";

  if (pathname === "/api/health") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        success: true,
        service: "govenics-setup",
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  const routeHandler = exactRoutes[pathname];
  if (routeHandler) {
    return routeHandler(req, res);
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ success: false, error: `Route not found: ${pathname}` }));
}
