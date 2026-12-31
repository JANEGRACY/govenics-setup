// api/_handlers/setup/data-sources.js
// Live telemetry & drill-down aggregator for Organization Setup Centre:
// DB (Supabase), CMS (WordPress REST API), Videos, Docs, Emails, Whatsapps.
// Strictly returns REAL live data — zero fake/mock records. Empty categories return [].

import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const DEFAULT_WP_URL = "https://cms.govenics.com/wp-json/wp/v2";
const DEFAULT_WP_USER = "gracejane";
const DEFAULT_WP_PASS = "H1Pv OZk6 makj fefb OLk4 QWe4";

function getWpHeaders() {
  const apiUrl = (process.env.WORDPRESS_API_URL || DEFAULT_WP_URL).replace(/\/$/, "");
  const username = process.env.WORDPRESS_USERNAME || DEFAULT_WP_USER;
  const appPass = (process.env.WORDPRESS_APP_PASSWORD || DEFAULT_WP_PASS).replace(/\s+/g, "");
  return {
    apiUrl,
    headers: {
      Authorization: `Basic ${Buffer.from(`${username}:${appPass}`).toString("base64")}`,
      Accept: "application/json",
    },
  };
}

async function safeSupabaseCount(sb, table, filterFn) {
  try {
    let query = sb.from(table).select("*", { count: "exact", head: true });
    if (filterFn) query = filterFn(query);
    const { count, error } = await query;
    if (error) return null;
    return typeof count === "number" ? count : null;
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout(url, headers = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return { ok: false, status: res.status, total: 0, data: null };
    const totalHeader = Number(res.headers.get("X-WP-Total") || "0");
    const data = await res.json().catch(() => null);
    return {
      ok: true,
      status: res.status,
      total: Number.isFinite(totalHeader) ? totalHeader : Array.isArray(data) ? data.length : 0,
      data,
    };
  } catch {
    return { ok: false, status: 0, total: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "GET") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const nowLabel = "Live now";
    const sb = getSupabaseAdmin();
    const { apiUrl: wpApiUrl, headers: wpHeaders } = getWpHeaders();

    // ── 1. DB (Real Supabase Tables) ────────────────────────────────────────
    const DB_TABLES = [
      { table: "registrations", name: "Organization Registrations", subType: "Supabase PostgreSQL", linkedModule: "Organization Configuration" },
      { table: "org_setup_profiles", name: "Organization Setup Profiles", subType: "Supabase PostgreSQL", linkedModule: "Organization Configuration" },
      { table: "org_discovered_obligations", name: "Discovered Compliance Obligations", subType: "Supabase PostgreSQL", linkedModule: "Compliance Discovery" },
      { table: "healthcare_facility_implementations", name: "Healthcare Facility Implementations", subType: "Supabase PostgreSQL", linkedModule: "Master Data Collection" },
      { table: "compliance_periodicity_rules", name: "Compliance Periodicity Rules", subType: "Supabase PostgreSQL", linkedModule: "Business Process Setup" },
      { table: "automation_jobs", name: "Automation Jobs", subType: "Supabase PostgreSQL", linkedModule: "Business Process Setup" },
      { table: "automation_execution_logs", name: "Automation Execution Logs", subType: "Audit Log Store", linkedModule: "Setup Readiness Review" },
      { table: "agent_execution_logs", name: "AI Agent Execution Logs", subType: "Audit Log Store", linkedModule: "Compliance Discovery" },
      { table: "sync_jobs", name: "Data Sync Jobs", subType: "Audit Log Store", linkedModule: "Master Data Collection" },
      { table: "leads", name: "Enterprise Leads", subType: "Supabase PostgreSQL", linkedModule: "Organization Configuration" },
      { table: "consultation_requests", name: "Consultation Requests", subType: "Supabase PostgreSQL", linkedModule: "Key Persons & Ownership" },
    ];

    const DOC_TABLES = [
      { table: "regulatory_documents", name: "Regulatory Documents Repository", subType: "Statutory Document", linkedModule: "Compliance Discovery" },
      { table: "regulatory_document_versions", name: "Regulatory Document Versions", subType: "Versioned Filing", linkedModule: "Setup Readiness Review" },
      { table: "daily_reports", name: "Daily Compliance Reports", subType: "Generated Report", linkedModule: "Setup Readiness Review" },
      { table: "weekly_reports", name: "Weekly Compliance Reports", subType: "Generated Report", linkedModule: "Setup Readiness Review" },
      { table: "monthly_reports", name: "Monthly Board Reports", subType: "Generated Report", linkedModule: "Setup Readiness Review" },
    ];

    const EMAIL_TABLES = [
      {
        table: "org_notification_rules",
        name: "Active Email Alert Rules",
        subType: "Email Notification Rule",
        linkedModule: "Notifications & Alerts",
        filter: (q) => q.eq("email_enabled", true),
      },
      { table: "email_logs", name: "Email Dispatch Logs", subType: "SMTP / Email Log", linkedModule: "Notifications & Alerts" },
      { table: "notification_logs", name: "Compliance Notification Logs", subType: "Alert Dispatch", linkedModule: "Notifications & Alerts" },
    ];

    const WHATSAPP_TABLES = [
      { table: "whatsapp_messages", name: "WhatsApp Business Messages", subType: "WhatsApp API", linkedModule: "Notifications & Alerts" },
      { table: "whatsapp_logs", name: "WhatsApp Alert Logs", subType: "WhatsApp Escalation", linkedModule: "Notifications & Alerts" },
      { table: "whatsapp_channels", name: "WhatsApp Broadcast Channels", subType: "Broadcast Channel", linkedModule: "Notifications & Alerts" },
    ];

    const [
      dbCounts,
      docCounts,
      emailCounts,
      waCounts,
      wpCategoriesRes,
      wpPagesRes,
      wpVideosRes,
      wpPdfsRes,
      storageBuckets,
    ] = await Promise.all([
      sb
        ? Promise.all(DB_TABLES.map(async (t) => ({ ...t, count: await safeSupabaseCount(sb, t.table) })))
        : Promise.resolve([]),
      sb
        ? Promise.all(DOC_TABLES.map(async (t) => ({ ...t, count: await safeSupabaseCount(sb, t.table) })))
        : Promise.resolve([]),
      sb
        ? Promise.all(EMAIL_TABLES.map(async (t) => ({ ...t, count: await safeSupabaseCount(sb, t.table, t.filter) })))
        : Promise.resolve([]),
      sb
        ? Promise.all(WHATSAPP_TABLES.map(async (t) => ({ ...t, count: await safeSupabaseCount(sb, t.table) })))
        : Promise.resolve([]),
      fetchJsonWithTimeout(`${wpApiUrl}/categories?per_page=100`, wpHeaders),
      fetchJsonWithTimeout(`${wpApiUrl}/pages?per_page=1`, wpHeaders),
      fetchJsonWithTimeout(`${wpApiUrl}/media?media_type=video&per_page=50`, wpHeaders),
      fetchJsonWithTimeout(`${wpApiUrl}/media?mime_type=application/pdf&per_page=50`, wpHeaders),
      sb
        ? sb.storage
            .listBuckets()
            .then((r) => (r.error ? [] : r.data || []))
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    // Build DB items (only real tables with count > 0)
    const dbItems = dbCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-db-${t.table}`,
        name: t.name,
        subType: t.subType,
        linkedModule: t.linkedModule,
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} rows`,
        owner: "Supabase DB",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    // Build CMS items from live WordPress categories & pages
    const cmsItems = [];
    if (wpCategoriesRes.ok && Array.isArray(wpCategoriesRes.data)) {
      for (const cat of wpCategoriesRes.data) {
        if (typeof cat.count === "number" && cat.count > 0) {
          cmsItems.push({
            id: `wp-cat-${cat.id}`,
            name: cat.name || cat.slug || `Category #${cat.id}`,
            subType: "WordPress CMS Category",
            linkedModule: "Compliance Discovery",
            recordsCount: cat.count,
            volumeLabel: `${cat.count} published posts`,
            owner: "WordPress CMS",
            status: "Connected",
            lastSynced: nowLabel,
            endpointOrPath: cat.link || `${wpApiUrl}/posts?categories=${cat.id}`,
          });
        }
      }
    }
    if (wpPagesRes.ok && wpPagesRes.total > 0) {
      cmsItems.push({
        id: "wp-pages",
        name: "Published CMS Pages",
        subType: "WordPress Pages",
        linkedModule: "Organization Configuration",
        recordsCount: wpPagesRes.total,
        volumeLabel: `${wpPagesRes.total} pages`,
        owner: "WordPress CMS",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `${wpApiUrl}/pages`,
      });
    }

    // Build Videos items from live WordPress video media (only if > 0)
    const videoItems = [];
    if (wpVideosRes.ok && Array.isArray(wpVideosRes.data) && wpVideosRes.data.length > 0) {
      for (const media of wpVideosRes.data) {
        videoItems.push({
          id: `wp-vid-${media.id}`,
          name: media.title?.rendered || media.slug || `Video #${media.id}`,
          subType: media.mime_type || "CMS Video",
          linkedModule: "Business Process Setup",
          recordsCount: 1,
          volumeLabel: media.media_details?.length_formatted || "Video clip",
          owner: "WordPress Media",
          status: "Connected",
          lastSynced: nowLabel,
          endpointOrPath: media.source_url || `${wpApiUrl}/media/${media.id}`,
        });
      }
    }

    // Build Docs items from live Supabase doc tables + WordPress PDF media + Storage buckets
    const docItems = docCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-doc-${t.table}`,
        name: t.name,
        subType: t.subType,
        linkedModule: t.linkedModule,
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} records`,
        owner: "Supabase Vault",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    if (wpPdfsRes.ok && wpPdfsRes.total > 0) {
      docItems.push({
        id: "wp-pdfs",
        name: "CMS Library PDF Documents",
        subType: "WordPress PDF Media",
        linkedModule: "Compliance Discovery",
        recordsCount: wpPdfsRes.total,
        volumeLabel: `${wpPdfsRes.total} PDFs`,
        owner: "WordPress CMS",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `${wpApiUrl}/media?mime_type=application/pdf`,
      });
    }

    if (Array.isArray(storageBuckets) && storageBuckets.length > 0 && sb) {
      for (const bucket of storageBuckets.slice(0, 6)) {
        try {
          const { data: files } = await sb.storage.from(bucket.name).list("", { limit: 100 });
          const fileCount = Array.isArray(files) ? files.filter((f) => f.id).length : 0;
          if (fileCount > 0) {
            docItems.push({
              id: `sb-bucket-${bucket.name}`,
              name: `Storage Bucket: ${bucket.name}`,
              subType: "Supabase Storage",
              linkedModule: "Master Data Collection",
              recordsCount: fileCount,
              volumeLabel: bucket.public ? "Public Bucket" : "Private Vault",
              owner: "Supabase Storage",
              status: "Connected",
              lastSynced: nowLabel,
              endpointOrPath: `storage://${bucket.name}`,
            });
          }
        } catch {
          // ignore inaccessible bucket
        }
      }
    }

    // Build Emails items from live Supabase email/notification tables (only if > 0)
    const emailItems = emailCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-email-${t.table}`,
        name: t.name,
        subType: t.subType,
        linkedModule: t.linkedModule,
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} entries`,
        owner: "Supabase Alerts",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    // Build Whatsapps items from live Supabase WhatsApp tables (only if > 0)
    const whatsappItems = waCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-wa-${t.table}`,
        name: t.name,
        subType: t.subType,
        linkedModule: t.linkedModule,
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} entries`,
        owner: "WhatsApp Business",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    return successResponse(res, {
      syncedAt: new Date().toISOString(),
      supabaseConnected: Boolean(sb),
      cmsConnected: Boolean(wpCategoriesRes.ok || wpPagesRes.ok),
      dataSources: {
        db: dbItems,
        cms: cmsItems,
        videos: videoItems,
        docs: docItems,
        emails: emailItems,
        whatsapps: whatsappItems,
      },
    });
  } catch (err) {
    console.error("[setup/data-sources] Error:", err);
    return errorResponse(res, 500, `Failed to load live data sources: ${err.message}`);
  }
}
