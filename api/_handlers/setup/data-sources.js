// api/_handlers/setup/data-sources.js
// Live telemetry & drill-down aggregator for Organization Setup Centre:
// DB (Supabase), CMS (WordPress REST API), Videos, Docs, Emails, Whatsapps.
// Strictly returns REAL live data with direct links — zero fake/mock records. Empty categories return [].

import { getSupabaseAdmin, getSupabaseConfig } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const DEFAULT_WP_URL = "https://cms.govenics.com/wp-json/wp/v2";
const DEFAULT_WP_USER = "gracejane";
const DEFAULT_WP_PASS = "H1Pv OZk6 makj fefb OLk4 QWe4";
const COMPLIANCE_ANALYTICS_FALLBACK = "https://govenics-compliance.vercel.app/api/supabase/analytics?limit=1";

function decodeHtmlEntities(str = "") {
  return String(str || "")
    .replace(/&#038;/g, "&")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/<[^>]*>/g, "")
    .trim();
}

function getWpHeaders() {
  const apiUrl = (process.env.WORDPRESS_API_URL || DEFAULT_WP_URL).replace(/\/$/, "");
  const username = process.env.WORDPRESS_USERNAME || DEFAULT_WP_USER;
  const appPass = (process.env.WORDPRESS_APP_PASSWORD || DEFAULT_WP_PASS).replace(/\s+/g, "");
  return {
    apiUrl,
    siteUrl: apiUrl.replace(/\/wp-json\/wp\/v2\/?$/, ""),
    headers: {
      Authorization: `Basic ${Buffer.from(`${username}:${appPass}`).toString("base64")}`,
      Accept: "application/json",
    },
  };
}

function getSupabaseDashboardUrl() {
  const { url } = getSupabaseConfig();
  const match = (url || "").match(/^https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
  if (match && match[1]) {
    return `https://supabase.com/dashboard/project/${match[1]}/editor`;
  }
  return "https://supabase.com/dashboard";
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

async function fetchJsonWithTimeout(url, headers = {}, timeoutMs = 5000) {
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
      total: Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : Array.isArray(data) ? data.length : 0,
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
    const supabaseDashboardUrl = getSupabaseDashboardUrl();
    const { apiUrl: wpApiUrl, siteUrl: wpSiteUrl, headers: wpHeaders } = getWpHeaders();

    // ── Real Supabase Tables ────────────────────────────────────────────────
    const DB_TABLES = [
      { table: "registrations", name: "Organization Registrations", subType: "Supabase PostgreSQL" },
      { table: "traffic_analytics", name: "Portal Traffic Analytics", subType: "Supabase PostgreSQL" },
      { table: "leads", name: "Enterprise Leads", subType: "Supabase PostgreSQL" },
      { table: "consultation_requests", name: "Consultation Requests", subType: "Supabase PostgreSQL" },
      { table: "org_setup_profiles", name: "Organization Setup Profiles", subType: "Supabase PostgreSQL" },
      { table: "org_discovered_obligations", name: "Discovered Compliance Obligations", subType: "Supabase PostgreSQL" },
      { table: "healthcare_facility_implementations", name: "Healthcare Facility Implementations", subType: "Supabase PostgreSQL" },
      { table: "compliance_periodicity_rules", name: "Compliance Periodicity Rules", subType: "Supabase PostgreSQL" },
      { table: "automation_jobs", name: "Automation Jobs", subType: "Supabase PostgreSQL" },
      { table: "automation_execution_logs", name: "Automation Execution Logs", subType: "Audit Log Store" },
      { table: "agent_execution_logs", name: "AI Agent Execution Logs", subType: "Audit Log Store" },
      { table: "sync_jobs", name: "Data Sync Jobs", subType: "Audit Log Store" },
    ];

    const DOC_TABLES = [
      { table: "regulatory_documents", name: "Regulatory Documents Repository", subType: "Statutory Document" },
      { table: "regulatory_document_versions", name: "Regulatory Document Versions", subType: "Versioned Filing" },
      { table: "daily_reports", name: "Daily Compliance Reports", subType: "Generated Report" },
      { table: "weekly_reports", name: "Weekly Compliance Reports", subType: "Generated Report" },
      { table: "monthly_reports", name: "Monthly Board Reports", subType: "Generated Report" },
    ];

    const EMAIL_TABLES = [
      {
        table: "org_notification_rules",
        name: "Active Email Alert Rules",
        subType: "Email Notification Rule",
        filter: (q) => q.eq("email_enabled", true),
      },
      { table: "email_logs", name: "Email Dispatch Logs", subType: "SMTP / Email Log" },
      { table: "notification_logs", name: "Compliance Notification Logs", subType: "Alert Dispatch" },
    ];

    const WHATSAPP_TABLES = [
      { table: "whatsapp_messages", name: "WhatsApp Business Messages", subType: "WhatsApp API" },
      { table: "whatsapp_logs", name: "WhatsApp Alert Logs", subType: "WhatsApp Escalation" },
      { table: "whatsapp_channels", name: "WhatsApp Broadcast Channels", subType: "Broadcast Channel" },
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
      fallbackAnalyticsRes,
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
      !sb ? fetchJsonWithTimeout(COMPLIANCE_ANALYTICS_FALLBACK) : Promise.resolve({ ok: false, data: null }),
    ]);

    // ── 1. DB Items ─────────────────────────────────────────────────────────
    let dbItems = dbCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-db-${t.table}`,
        name: t.name,
        subType: t.subType,
        externalUrl: supabaseDashboardUrl,
        linkLabel: "Open in Supabase",
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} rows`,
        owner: "Supabase DB",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    // Live Compliance Portal Supabase fallback if env vars are still propagating
    let supabaseConnected = Boolean(sb);
    if (!sb && fallbackAnalyticsRes?.ok && fallbackAnalyticsRes.data?.summary) {
      const s = fallbackAnalyticsRes.data.summary;
      supabaseConnected = true;
      const summaryRows = [
        { key: "traffic_analytics", name: "Portal Traffic Analytics", count: Number(s.totalVisitors || 0) },
        { key: "registrations", name: "Organization Registrations", count: Number(s.registrations || 0) },
        { key: "leads", name: "Enterprise Leads", count: Number(s.totalLeads || 0) },
        { key: "behavior_metrics", name: "Behavioral Events", count: Number(s.behavioralEvents || 0) },
        { key: "strategy_sessions", name: "Strategy Sessions", count: Number(s.strategySessions || 0) },
        { key: "chatbot_leads", name: "AI Chatbot Leads", count: Number(s.chatbotLeads || 0) },
        { key: "consultation_requests", name: "Consultation Requests", count: Number(s.consultationRequests || 0) },
      ];
      dbItems = summaryRows
        .filter((r) => r.count > 0)
        .map((r) => ({
          id: `sb-db-${r.key}`,
          name: r.name,
          subType: "Supabase PostgreSQL",
          externalUrl: supabaseDashboardUrl,
          linkLabel: "Open in Supabase",
          recordsCount: r.count,
          volumeLabel: `${r.count.toLocaleString("en-IN")} rows`,
          owner: "Supabase DB",
          status: "Connected",
          lastSynced: nowLabel,
          endpointOrPath: `supabase://public.${r.key}`,
        }));
    }

    // ── 2. CMS Items (Direct WordPress CMS Links) ───────────────────────────
    const cmsItems = [];
    if (wpCategoriesRes.ok && Array.isArray(wpCategoriesRes.data)) {
      for (const cat of wpCategoriesRes.data) {
        if (typeof cat.count === "number" && cat.count > 0) {
          const directUrl = cat.link || `${wpSiteUrl}/category/${cat.slug}/`;
          cmsItems.push({
            id: `wp-cat-${cat.id}`,
            name: decodeHtmlEntities(cat.name || cat.slug || `Category #${cat.id}`),
            subType: "WordPress CMS Category",
            externalUrl: directUrl,
            linkLabel: "Open in CMS",
            recordsCount: cat.count,
            volumeLabel: `${cat.count} published posts`,
            owner: "WordPress CMS",
            status: "Connected",
            lastSynced: nowLabel,
            endpointOrPath: directUrl,
          });
        }
      }
    }
    if (wpPagesRes.ok && wpPagesRes.total > 0) {
      cmsItems.push({
        id: "wp-pages",
        name: "Published CMS Pages",
        subType: "WordPress Pages",
        externalUrl: wpSiteUrl,
        linkLabel: "Open CMS Site",
        recordsCount: wpPagesRes.total,
        volumeLabel: `${wpPagesRes.total} pages`,
        owner: "WordPress CMS",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: wpSiteUrl,
      });
    }

    // ── 3. Videos Items (Direct Video Links) ────────────────────────────────
    const videoItems = [];
    if (wpVideosRes.ok && Array.isArray(wpVideosRes.data) && wpVideosRes.data.length > 0) {
      for (const media of wpVideosRes.data) {
        const directVideoUrl = media.source_url || media.link || `${wpSiteUrl}/?attachment_id=${media.id}`;
        const rawTitle = decodeHtmlEntities(media.title?.rendered || media.slug || `Video #${media.id}`);
        videoItems.push({
          id: `wp-vid-${media.id}`,
          name: rawTitle,
          subType: media.mime_type || "video/mp4",
          externalUrl: directVideoUrl,
          linkLabel: "Watch Video",
          recordsCount: 1,
          volumeLabel: media.media_details?.length_formatted || "Video clip",
          owner: "WordPress Media",
          status: "Connected",
          lastSynced: nowLabel,
          endpointOrPath: directVideoUrl,
        });
      }
    }

    // ── 4. Docs Items (Supabase Docs + Direct CMS PDF Links) ────────────────
    const docItems = docCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-doc-${t.table}`,
        name: t.name,
        subType: t.subType,
        externalUrl: supabaseDashboardUrl,
        linkLabel: "Open in Supabase",
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} records`,
        owner: "Supabase Vault",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    if (wpPdfsRes.ok && Array.isArray(wpPdfsRes.data) && wpPdfsRes.data.length > 0) {
      for (const pdf of wpPdfsRes.data) {
        const directPdfUrl = pdf.source_url || pdf.link || `${wpSiteUrl}/?attachment_id=${pdf.id}`;
        docItems.push({
          id: `wp-pdf-${pdf.id}`,
          name: decodeHtmlEntities(pdf.title?.rendered || pdf.slug || `Document #${pdf.id}`),
          subType: "CMS PDF Document",
          externalUrl: directPdfUrl,
          linkLabel: "Open PDF",
          recordsCount: 1,
          volumeLabel: "PDF Document",
          owner: "WordPress CMS",
          status: "Connected",
          lastSynced: nowLabel,
          endpointOrPath: directPdfUrl,
        });
      }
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
              externalUrl: supabaseDashboardUrl.replace(/\/editor$/, "/storage/buckets"),
              linkLabel: "Open Bucket",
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

    // ── 5. Emails Items ─────────────────────────────────────────────────────
    const emailItems = emailCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-email-${t.table}`,
        name: t.name,
        subType: t.subType,
        externalUrl: supabaseDashboardUrl,
        linkLabel: "Open in Supabase",
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} entries`,
        owner: "Supabase Alerts",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    // ── 6. Whatsapps Items ──────────────────────────────────────────────────
    const whatsappItems = waCounts
      .filter((t) => typeof t.count === "number" && t.count > 0)
      .map((t) => ({
        id: `sb-wa-${t.table}`,
        name: t.name,
        subType: t.subType,
        externalUrl: supabaseDashboardUrl,
        linkLabel: "Open in Supabase",
        recordsCount: t.count,
        volumeLabel: `${t.count.toLocaleString("en-IN")} entries`,
        owner: "WhatsApp Business",
        status: "Connected",
        lastSynced: nowLabel,
        endpointOrPath: `supabase://public.${t.table}`,
      }));

    return successResponse(res, {
      syncedAt: new Date().toISOString(),
      supabaseConnected,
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
