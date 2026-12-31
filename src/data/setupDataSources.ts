// src/data/setupDataSources.ts
// Types and category metadata for the 6 GOVENICS Organization Setup
// Data & Communication Channels: DB, CMS, Videos, Docs, Emails, and Whatsapps.
// Strictly uses live synced data from /api/setup/data-sources (no fake/mock seed data).

export type DataSourceCategoryKey =
  | "db"
  | "cms"
  | "videos"
  | "docs"
  | "emails"
  | "whatsapps";

export type DataSourceStatus = "Connected" | "Syncing" | "Needs Attention" | "Paused";

export interface DataSourceItem {
  id: string;
  name: string;
  subType: string;
  linkedModule?: string;
  externalUrl?: string;
  linkLabel?: string;
  recordsCount: number;
  volumeLabel: string;
  owner: string;
  status: DataSourceStatus;
  lastSynced: string;
  endpointOrPath: string;
}

export type SetupDataSourcesMap = Record<DataSourceCategoryKey, DataSourceItem[]>;

export interface DataSourceCategoryMeta {
  key: DataSourceCategoryKey;
  label: string;
  shortTitle: string;
  tagline: string;
  unitLabel: string;
  accentFrom: string;
  accentTo: string;
  badgeBg: string;
  badgeText: string;
  iconBg: string;
  iconColor: string;
  ringColor: string;
  defaultSubTypes: string[];
}

export const DATA_SOURCE_CATEGORIES: DataSourceCategoryMeta[] = [
  {
    key: "db",
    label: "DB",
    shortTitle: "Databases (Supabase)",
    tagline: "Live Supabase PostgreSQL tables & operational records synced for compliance tracking",
    unitLabel: "Records",
    accentFrom: "from-[#0C2D9C]",
    accentTo: "to-[#2563EB]",
    badgeBg: "bg-blue-50 border-blue-200",
    badgeText: "text-[#102D78]",
    iconBg: "bg-blue-50",
    iconColor: "text-[#2457D6]",
    ringColor: "ring-[#2457D6]",
    defaultSubTypes: ["Supabase PostgreSQL", "ERP / SAP Connector", "HRMS Database", "Audit Log Store"],
  },
  {
    key: "cms",
    label: "CMS",
    shortTitle: "WordPress CMS Library",
    tagline: "Live published categories, regulatory articles, SOPs & pages synced from GOVENICS CMS",
    unitLabel: "Pages",
    accentFrom: "from-indigo-700",
    accentTo: "to-violet-600",
    badgeBg: "bg-indigo-50 border-indigo-200",
    badgeText: "text-indigo-800",
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    ringColor: "ring-indigo-600",
    defaultSubTypes: ["WordPress CMS Category", "WordPress Pages", "Policy Portal", "SOP Knowledge Base"],
  },
  {
    key: "videos",
    label: "Videos",
    shortTitle: "Training & Audit Videos",
    tagline: "Live video media synced from CMS media library and compliance storage buckets",
    unitLabel: "Videos",
    accentFrom: "from-sky-700",
    accentTo: "to-cyan-600",
    badgeBg: "bg-sky-50 border-sky-200",
    badgeText: "text-sky-800",
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
    ringColor: "ring-sky-600",
    defaultSubTypes: ["CMS Video", "Safety Training", "Facility Walkthrough", "SOP Tutorial"],
  },
  {
    key: "docs",
    label: "Docs",
    shortTitle: "Statutory Docs & Files",
    tagline: "Live regulatory documents, generated compliance reports, CMS PDFs & Supabase storage vaults",
    unitLabel: "Files",
    accentFrom: "from-amber-600",
    accentTo: "to-orange-500",
    badgeBg: "bg-amber-50 border-amber-200",
    badgeText: "text-amber-800",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    ringColor: "ring-amber-500",
    defaultSubTypes: ["Statutory Document", "Generated Report", "WordPress PDF Media", "Supabase Storage"],
  },
  {
    key: "emails",
    label: "Emails",
    shortTitle: "Compliance Emails",
    tagline: "Live configured email alert rules and notification dispatch logs from Supabase",
    unitLabel: "Threads",
    accentFrom: "from-rose-600",
    accentTo: "to-pink-600",
    badgeBg: "bg-rose-50 border-rose-200",
    badgeText: "text-rose-800",
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    ringColor: "ring-rose-500",
    defaultSubTypes: ["Email Notification Rule", "SMTP / Email Log", "Alert Dispatch", "Regulatory Inbox"],
  },
  {
    key: "whatsapps",
    label: "Whatsapps",
    shortTitle: "WhatsApp Channels",
    tagline: "Live WhatsApp Business alert channels, escalation logs & field evidence intake",
    unitLabel: "Messages",
    accentFrom: "from-emerald-600",
    accentTo: "to-teal-600",
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-800",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    ringColor: "ring-emerald-600",
    defaultSubTypes: ["WhatsApp API", "WhatsApp Escalation", "Broadcast Channel", "Field Evidence Intake"],
  },
];

export function buildEmptyDataSources(): SetupDataSourcesMap {
  return {
    db: [],
    cms: [],
    videos: [],
    docs: [],
    emails: [],
    whatsapps: [],
  };
}
