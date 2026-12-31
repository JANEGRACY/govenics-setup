// src/data/setupDataSources.ts
// Structured models and sector-aware seed data for the 6 GOVENICS Organization Setup
// Data & Communication Channels: DB, CMS, Videos, Docs, Emails, and Whatsapps.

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
  linkedModule: string;
  recordsCount: number;
  volumeLabel: string;
  owner: string;
  status: DataSourceStatus;
  lastSynced: string;
  endpointOrPath: string;
}

export interface DataSourceCategoryState {
  key: DataSourceCategoryKey;
  items: DataSourceItem[];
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
    shortTitle: "Databases & ERP",
    tagline: "Relational DBs, ERP/HRMS schemas & statutory registers synced for live compliance checks",
    unitLabel: "Records",
    accentFrom: "from-[#0C2D9C]",
    accentTo: "to-[#2563EB]",
    badgeBg: "bg-blue-50 border-blue-200",
    badgeText: "text-[#102D78]",
    iconBg: "bg-blue-50",
    iconColor: "text-[#2457D6]",
    ringColor: "ring-[#2457D6]",
    defaultSubTypes: ["PostgreSQL / Supabase", "ERP / SAP Connector", "HRMS Database", "Audit Log Store"],
  },
  {
    key: "cms",
    label: "CMS",
    shortTitle: "Content & Policy CMS",
    tagline: "Published SOPs, compliance policies, regulatory circulars & internal knowledge portals",
    unitLabel: "Pages",
    accentFrom: "from-indigo-700",
    accentTo: "to-violet-600",
    badgeBg: "bg-indigo-50 border-indigo-200",
    badgeText: "text-indigo-800",
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    ringColor: "ring-indigo-600",
    defaultSubTypes: ["Policy Portal", "SOP Knowledge Base", "Regulatory Circulars", "Intranet Wiki"],
  },
  {
    key: "videos",
    label: "Videos",
    shortTitle: "Training & Audit Videos",
    tagline: "Safety induction modules, walkthrough inspections, mock drills & compliance video guides",
    unitLabel: "Videos",
    accentFrom: "from-sky-700",
    accentTo: "to-cyan-600",
    badgeBg: "bg-sky-50 border-sky-200",
    badgeText: "text-sky-800",
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
    ringColor: "ring-sky-600",
    defaultSubTypes: ["Safety Training", "Facility Walkthrough", "Mock Drill Clip", "SOP Tutorial"],
  },
  {
    key: "docs",
    label: "Docs",
    shortTitle: "Statutory Docs & Files",
    tagline: "Indexed licenses, certificates, statutory returns, board resolutions & audit evidence PDFs",
    unitLabel: "Files",
    accentFrom: "from-amber-600",
    accentTo: "to-orange-500",
    badgeBg: "bg-amber-50 border-amber-200",
    badgeText: "text-amber-800",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    ringColor: "ring-amber-500",
    defaultSubTypes: ["Statutory License", "Filing / Return PDF", "Audit Evidence", "Policy Document"],
  },
  {
    key: "emails",
    label: "Emails",
    shortTitle: "Compliance Emails",
    tagline: "Monitored regulatory inboxes, filing receipts, auditor threads & automated deadline digests",
    unitLabel: "Threads",
    accentFrom: "from-rose-600",
    accentTo: "to-pink-600",
    badgeBg: "bg-rose-50 border-rose-200",
    badgeText: "text-rose-800",
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    ringColor: "ring-rose-500",
    defaultSubTypes: ["Regulatory Inbox", "Reminder Digest", "Escalation Alert", "Auditor Thread"],
  },
  {
    key: "whatsapps",
    label: "Whatsapps",
    shortTitle: "WhatsApp Channels",
    tagline: "WhatsApp Business alerts, plant/floor escalation broadcasts & rapid field evidence intake",
    unitLabel: "Messages",
    accentFrom: "from-emerald-600",
    accentTo: "to-teal-600",
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-800",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    ringColor: "ring-emerald-600",
    defaultSubTypes: ["Escalation Group", "Renewal Bot", "Field Evidence Intake", "Broadcast Channel"],
  },
];

export function buildDefaultDataSources(
  industryMode: "healthcare" | "factory" | "other",
  ownerName = "Compliance Lead"
): SetupDataSourcesMap {
  const isHc = industryMode === "healthcare";

  return {
    db: [
      {
        id: "db-1",
        name: isHc ? "HIS Clinical & Bed Registry DB" : "ERP Plant & Operations DB",
        subType: "PostgreSQL / Supabase",
        linkedModule: "Master Data Collection",
        recordsCount: isHc ? 14820 : 18450,
        volumeLabel: "1.4 GB",
        owner: ownerName,
        status: "Connected",
        lastSynced: "4 mins ago",
        endpointOrPath: isHc ? "pg://his-prod/clinical_registry" : "pg://erp-prod/plant_ops",
      },
      {
        id: "db-2",
        name: "HRMS Workforce & Payroll Register",
        subType: "HRMS Database",
        linkedModule: "Roles & Responsibilities",
        recordsCount: isHc ? 2460 : 3120,
        volumeLabel: "320 MB",
        owner: "HR & Payroll Ops",
        status: "Connected",
        lastSynced: "12 mins ago",
        endpointOrPath: "pg://hrms-sync/statutory_registers",
      },
      {
        id: "db-3",
        name: isHc ? "BMW & Lab Equipment Calibration DB" : "EHS & Hazardous Waste Ledger DB",
        subType: "Audit Log Store",
        linkedModule: "Business Process Setup",
        recordsCount: isHc ? 6190 : 4890,
        volumeLabel: "540 MB",
        owner: isHc ? "Biomedical Engg" : "EHS Compliance",
        status: "Connected",
        lastSynced: "28 mins ago",
        endpointOrPath: isHc ? "pg://bmw-logs/manifest_ledger" : "pg://ehs-prod/waste_ledger",
      },
      {
        id: "db-4",
        name: "GST & Statutory Tax Filing Ledger",
        subType: "ERP / SAP Connector",
        linkedModule: "Organization Configuration",
        recordsCount: 9410,
        volumeLabel: "780 MB",
        owner: "Finance & Tax",
        status: "Needs Attention",
        lastSynced: "3 hrs ago",
        endpointOrPath: "sap://finance/gst_returns_v2",
      },
    ],
    cms: [
      {
        id: "cms-1",
        name: isHc ? "NABH Clinical SOP & Policy Portal" : "ISO & Factory SOP Knowledge Portal",
        subType: "Policy Portal",
        linkedModule: "Compliance Discovery",
        recordsCount: isHc ? 142 : 118,
        volumeLabel: "38 Categories",
        owner: ownerName,
        status: "Connected",
        lastSynced: "15 mins ago",
        endpointOrPath: "/cms/policies/active-sops",
      },
      {
        id: "cms-2",
        name: "Regulatory Circulars & Gazette Feed",
        subType: "Regulatory Circulars",
        linkedModule: "Compliance Discovery",
        recordsCount: 86,
        volumeLabel: "14 Authorities",
        owner: "Legal & Regulatory",
        status: "Connected",
        lastSynced: "35 mins ago",
        endpointOrPath: "/cms/circulars/india-statutory",
      },
      {
        id: "cms-3",
        name: "Departmental Audit Playbooks & Checklists",
        subType: "SOP Knowledge Base",
        linkedModule: "Roles & Responsibilities",
        recordsCount: 54,
        volumeLabel: "12 Functions",
        owner: "Internal Audit",
        status: "Connected",
        lastSynced: "1 hr ago",
        endpointOrPath: "/cms/playbooks/audit-checklists",
      },
      {
        id: "cms-4",
        name: "Employee Code of Conduct & POSH Wiki",
        subType: "Intranet Wiki",
        linkedModule: "Key Persons & Ownership",
        recordsCount: 29,
        volumeLabel: "4 Languages",
        owner: "HR Compliance",
        status: "Paused",
        lastSynced: "2 days ago",
        endpointOrPath: "/cms/intranet/posh-handbook",
      },
    ],
    videos: [
      {
        id: "vid-1",
        name: isHc ? "Infection Control & BMW Segregation Training" : "Industrial EHS & Lockout-Tagout Safety",
        subType: "Safety Training",
        linkedModule: "Business Process Setup",
        recordsCount: 24,
        volumeLabel: "6h 40m",
        owner: isHc ? "Nursing Quality" : "EHS Safety Officer",
        status: "Connected",
        lastSynced: "18 mins ago",
        endpointOrPath: "cdn://govenics-media/training/safety",
      },
      {
        id: "vid-2",
        name: "Fire Safety & Emergency Evacuation Mock Drills",
        subType: "Mock Drill Clip",
        linkedModule: "Master Data Collection",
        recordsCount: 14,
        volumeLabel: "3h 15m",
        owner: "Facility Admin",
        status: "Connected",
        lastSynced: "2 hrs ago",
        endpointOrPath: "cdn://govenics-media/drills/fire-noc",
      },
      {
        id: "vid-3",
        name: "Quarterly Compliance Inspection Walkthroughs",
        subType: "Facility Walkthrough",
        linkedModule: "Setup Readiness Review",
        recordsCount: 19,
        volumeLabel: "5h 05m",
        owner: ownerName,
        status: "Connected",
        lastSynced: "Yesterday",
        endpointOrPath: "cdn://govenics-media/audits/walkthroughs",
      },
      {
        id: "vid-4",
        name: "POSH Awareness & Statutory Induction Series",
        subType: "SOP Tutorial",
        linkedModule: "Key Persons & Ownership",
        recordsCount: 11,
        volumeLabel: "2h 50m",
        owner: "HR & Legal",
        status: "Syncing",
        lastSynced: "Syncing now",
        endpointOrPath: "cdn://govenics-media/hr/posh-series",
      },
    ],
    docs: [
      {
        id: "doc-1",
        name: isHc ? "CEA, AERB, BMW & Fire NOC Certificates" : "Factory License, SPCB CTO & Fire NOC Vault",
        subType: "Statutory License",
        linkedModule: "Master Data Collection",
        recordsCount: 48,
        volumeLabel: "184 MB PDF",
        owner: ownerName,
        status: "Connected",
        lastSynced: "8 mins ago",
        endpointOrPath: "/vault/licenses/statutory-certs",
      },
      {
        id: "doc-2",
        name: "Monthly GST, EPF, ESIC & TDS Filing Receipts",
        subType: "Filing / Return PDF",
        linkedModule: "Organization Configuration",
        recordsCount: 312,
        volumeLabel: "612 MB PDF",
        owner: "Finance & Tax",
        status: "Connected",
        lastSynced: "22 mins ago",
        endpointOrPath: "/vault/filings/fy-2026-27",
      },
      {
        id: "doc-3",
        name: "ISO & Internal Audit Evidence Dossiers",
        subType: "Audit Evidence",
        linkedModule: "Setup Readiness Review",
        recordsCount: 164,
        volumeLabel: "1.1 GB",
        owner: "Internal Audit",
        status: "Connected",
        lastSynced: "1 hr ago",
        endpointOrPath: "/vault/evidence/iso-dossiers",
      },
      {
        id: "doc-4",
        name: "Vendor Compliance & Annual Renewal Contracts",
        subType: "Policy Document",
        linkedModule: "Business Process Setup",
        recordsCount: 73,
        volumeLabel: "290 MB",
        owner: "Procurement Legal",
        status: "Needs Attention",
        lastSynced: "5 hrs ago",
        endpointOrPath: "/vault/contracts/vendor-slas",
      },
    ],
    emails: [
      {
        id: "eml-1",
        name: "compliance-notices@organization.com",
        subType: "Regulatory Inbox",
        linkedModule: "Notifications & Alerts",
        recordsCount: 1248,
        volumeLabel: "99.4% Delivered",
        owner: ownerName,
        status: "Connected",
        lastSynced: "2 mins ago",
        endpointOrPath: "imap://compliance-notices@organization.com",
      },
      {
        id: "eml-2",
        name: "Automated T-30 / T-15 / T-7 Deadline Digests",
        subType: "Reminder Digest",
        linkedModule: "Notifications & Alerts",
        recordsCount: 842,
        volumeLabel: "Weekly + Daily",
        owner: "GOVENICS Alert Engine",
        status: "Connected",
        lastSynced: "10 mins ago",
        endpointOrPath: "smtp://alerts.govenics.io/digests",
      },
      {
        id: "eml-3",
        name: "L2 & L3 Overdue Escalation Dispatch",
        subType: "Escalation Alert",
        linkedModule: "Key Persons & Ownership",
        recordsCount: 196,
        volumeLabel: "3 Active Rules",
        owner: "Executive Desk",
        status: "Connected",
        lastSynced: "45 mins ago",
        endpointOrPath: "smtp://alerts.govenics.io/escalations",
      },
      {
        id: "eml-4",
        name: "External Statutory Auditor Correspondence",
        subType: "Auditor Thread",
        linkedModule: "Setup Readiness Review",
        recordsCount: 318,
        volumeLabel: "28 Open Threads",
        owner: "Internal Audit",
        status: "Connected",
        lastSynced: "1 hr ago",
        endpointOrPath: "imap://audit-desk@organization.com",
      },
    ],
    whatsapps: [
      {
        id: "wa-1",
        name: isHc ? "Hospital Statutory Escalation Group" : "Plant Floor EHS & Escalation Alerts",
        subType: "Escalation Group",
        linkedModule: "Notifications & Alerts",
        recordsCount: 642,
        volumeLabel: "96% Read Rate",
        owner: ownerName,
        status: "Connected",
        lastSynced: "3 mins ago",
        endpointOrPath: "wa-business://+91-98XXX-10200/escalations",
      },
      {
        id: "wa-2",
        name: "License & NOC Renewal Ping Bot",
        subType: "Renewal Bot",
        linkedModule: "Master Data Collection",
        recordsCount: 284,
        volumeLabel: "Auto T-30/T-7",
        owner: "GOVENICS WA Bot",
        status: "Connected",
        lastSynced: "14 mins ago",
        endpointOrPath: "wa-business://+91-98XXX-10201/renewals",
      },
      {
        id: "wa-3",
        name: "Field Inspection Photo & Evidence Intake",
        subType: "Field Evidence Intake",
        linkedModule: "Business Process Setup",
        recordsCount: 419,
        volumeLabel: "118 Verified",
        owner: isHc ? "Facility Supervisors" : "Site Supervisors",
        status: "Connected",
        lastSynced: "32 mins ago",
        endpointOrPath: "wa-business://+91-98XXX-10202/field-intake",
      },
      {
        id: "wa-4",
        name: "Executive Compliance Broadcast Channel",
        subType: "Broadcast Channel",
        linkedModule: "Key Persons & Ownership",
        recordsCount: 152,
        volumeLabel: "18 Subscribers",
        owner: "CCO / Leadership",
        status: "Needs Attention",
        lastSynced: "4 hrs ago",
        endpointOrPath: "wa-business://+91-98XXX-10203/exec-broadcast",
      },
    ],
  };
}
