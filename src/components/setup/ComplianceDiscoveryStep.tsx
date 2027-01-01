// src/components/setup/ComplianceDiscoveryStep.tsx
// Module 8: Compliance Discovery — Organized like Master Compliance with Frequency buckets
// (Monthly, Quarterly, Half-Yearly, Yearly/Annual, Event/Renewal), Org Members, RACI Roles,
// Escalation Levels (L1→L2→L3), and direct links to CMS Library, Compliance Agents, and Master Compliance.

import { useMemo, useState } from "react";
import { navigateToCompliancePortal } from "@/utils/compliancePortalHandoff";
import type {
  DiscoveredObligationItem,
  EmployeeItem,
  KeyPersonItem,
  NotificationRulesData,
  RoleRaciItem,
} from "@/hooks/useOrganizationSetup";
import {
  Sparkles,
  CheckCircle2,
  Search,
  Award,
  Calendar,
  BookMarked,
  LayoutDashboard,
  Bot,
  Layers,
  List,
  FolderKanban,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  Globe,
  Workflow,
  Users,
  Clock,
  ExternalLink,
} from "lucide-react";

interface Props {
  discovered: DiscoveredObligationItem[];
  rolesRaci: RoleRaciItem[];
  employees: EmployeeItem[];
  keyPersons: KeyPersonItem[];
  notifications: NotificationRulesData;
  activatedAt?: string;
  saving: boolean;
  onActivate: (obligations: DiscoveredObligationItem[]) => Promise<boolean>;
}

type FrequencyBucket =
  | "Monthly"
  | "Quarterly"
  | "Half-Yearly"
  | "Yearly / Annual"
  | "Event / Renewal";

const CMS_BASE_URL = "https://cms.govenics.com";

function classifyFrequency(freqRaw: string): FrequencyBucket {
  const f = (freqRaw || "").toLowerCase();
  if (f.includes("month") || f.includes("daily") || f.includes("week") || f.includes("ongoing")) {
    return "Monthly";
  }
  if (f.includes("quarter")) return "Quarterly";
  if (f.includes("half") || f.includes("semi") || f.includes("6 month")) return "Half-Yearly";
  if (f.includes("annual") || f.includes("year")) return "Yearly / Annual";
  return "Event / Renewal";
}

function frequencyPillStyle(bucket: FrequencyBucket): string {
  switch (bucket) {
    case "Monthly":
      return "bg-blue-50 text-[#102D78] border-blue-200";
    case "Quarterly":
      return "bg-indigo-50 text-indigo-800 border-indigo-200";
    case "Half-Yearly":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "Yearly / Annual":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    default:
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

function resolveComplianceAgent(o: DiscoveredObligationItem): string {
  const text = `${o.functionKey} ${o.functionName} ${o.complianceName} ${o.actAndRule}`.toLowerCase();
  if (/licens|cea|permit|registration|factory act|establishment/.test(text)) return "Licensing Agent";
  if (/bmw|waste|spcb|pollution|etp|stp|environment|esg|ehs/.test(text)) return "EHS / BMW Agent";
  if (/pharm|drug|ndps|narcotic|blood|transfusion/.test(text)) return "Pharmacy Agent";
  if (/aerb|pcpndt|radiation|equipment|calibration|lab|nabl|diagnostic/.test(text)) return "Diagnostics Agent";
  if (/ipc|hai|infection|ot|icu|clinical|patient|nabh|surgical/.test(text)) return "Clinical Agent";
  if (/fire|building|lift|electrical|boiler|peso|safety|disaster/.test(text)) return "Fire & Safety Agent";
  if (/dpdp|privacy|cyber|cert-in|abdm|ehr|it|data|records/.test(text)) return "Privacy & IT Agent";
  if (/gst|tax|tds|finance|account|audit|roc|mca/.test(text)) return "Tax & Finance Agent";
  if (/labour|hr|epf|esic|posh|clra|wage|staff|credential/.test(text)) return "HR & Labour Agent";
  return "GRC AI Agent";
}

function buildCmsSearchUrl(o: DiscoveredObligationItem): string {
  const keyword = (o.complianceName || o.actAndRule || o.functionName)
    .replace(/\([^)]*\)/g, "")
    .split(/[,–-]/)[0]
    .trim()
    .slice(0, 60);
  return `${CMS_BASE_URL}/?s=${encodeURIComponent(keyword)}`;
}

function criticalityPill(level: DiscoveredObligationItem["criticality"]): string {
  switch (level) {
    case "Critical":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "High":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Medium":
      return "bg-blue-50 text-[#102D78] border-blue-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export function ComplianceDiscoveryStep({
  discovered,
  rolesRaci,
  employees,
  keyPersons,
  notifications,
  activatedAt,
  saving,
  onActivate,
}: Props) {
  const [overrides, setOverrides] = useState<
    Record<string, DiscoveredObligationItem["applicabilityStatus"]>
  >({});
  const [filterStatus, setFilterStatus] = useState<
    "all" | "Applicable" | "Conditional" | "Not Applicable"
  >("all");
  const [filterFrequency, setFilterFrequency] = useState<"all" | FrequencyBucket>("all");
  const [filterFunction, setFilterFunction] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"frequency" | "function" | "table">("frequency");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const raciMap = useMemo(
    () => new Map(rolesRaci.map((r) => [r.functionKey, r])),
    [rolesRaci]
  );

  // Resolve assigned org member (Key Person or Employee) for a given compliance obligation
  const resolveAssignedMember = (o: DiscoveredObligationItem): { name: string; roleTitle: string } => {
    const matchedKp = keyPersons.find(
      (kp) =>
        kp.fullName.trim() &&
        (kp.functionKeys.includes(o.functionKey) ||
          kp.departmentName.toLowerCase().includes(o.functionName.toLowerCase()))
    );
    if (matchedKp) {
      return { name: matchedKp.fullName, roleTitle: matchedKp.statutoryRole };
    }

    const matchedEmp = employees.find(
      (emp) =>
        emp.fullName.trim() &&
        (emp.departmentName.toLowerCase().includes(o.functionName.toLowerCase()) ||
          o.functionName.toLowerCase().includes(emp.departmentName.toLowerCase()))
    );
    if (matchedEmp) {
      return { name: matchedEmp.fullName, roleTitle: matchedEmp.designation };
    }

    const primaryKp = keyPersons.find((kp) => kp.fullName.trim());
    if (primaryKp) return { name: primaryKp.fullName, roleTitle: primaryKp.statutoryRole };

    const primaryEmp = employees.find((emp) => emp.fullName.trim());
    if (primaryEmp) return { name: primaryEmp.fullName, roleTitle: primaryEmp.designation };

    return { name: "Unassigned", roleTitle: "Set in Master Data / Key Persons" };
  };

  const merged = useMemo(
    () =>
      discovered.map((o) => ({
        ...o,
        applicabilityStatus: overrides[o.templateId] || o.applicabilityStatus,
        freqBucket: classifyFrequency(o.frequency),
      })),
    [discovered, overrides]
  );

  const functionNames = useMemo(() => {
    const set = new Set<string>();
    for (const o of merged) set.add(o.functionName);
    return Array.from(set).sort();
  }, [merged]);

  const counts = useMemo(() => {
    const byFreq: Record<FrequencyBucket, number> = {
      Monthly: 0,
      Quarterly: 0,
      "Half-Yearly": 0,
      "Yearly / Annual": 0,
      "Event / Renewal": 0,
    };
    let applicable = 0;
    let conditional = 0;
    let na = 0;
    for (const o of merged) {
      byFreq[o.freqBucket] += 1;
      if (o.applicabilityStatus === "Applicable") applicable += 1;
      else if (o.applicabilityStatus === "Conditional") conditional += 1;
      else na += 1;
    }
    return { total: merged.length, applicable, conditional, na, byFreq };
  }, [merged]);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return merged.filter((o) => {
      if (filterStatus !== "all" && o.applicabilityStatus !== filterStatus) return false;
      if (filterFrequency !== "all" && o.freqBucket !== filterFrequency) return false;
      if (filterFunction !== "all" && o.functionName !== filterFunction) return false;
      if (q) {
        const member = resolveAssignedMember(o);
        const raci = raciMap.get(o.functionKey);
        const hay = `${o.templateId} ${o.complianceName} ${o.actAndRule} ${o.functionName} ${o.frequency} ${o.freqBucket} ${o.isoStandard} ${member.name} ${member.roleTitle} ${raci?.responsibleRole || ""} ${raci?.accountableRole || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [merged, filterStatus, filterFrequency, filterFunction, searchQuery, raciMap, employees, keyPersons]);

  const groupedEntries = useMemo(() => {
    const map = new Map<string, typeof visible>();
    if (viewMode === "frequency") {
      const order: FrequencyBucket[] = [
        "Monthly",
        "Quarterly",
        "Half-Yearly",
        "Yearly / Annual",
        "Event / Renewal",
      ];
      for (const bucket of order) {
        const items = visible.filter((o) => o.freqBucket === bucket);
        if (items.length > 0) map.set(bucket, items);
      }
      return Array.from(map.entries());
    }
    for (const o of visible) {
      const key = o.functionName || "General Compliance";
      const list = map.get(key) || [];
      list.push(o);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [visible, viewMode]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderObligationRow = (o: (typeof merged)[number]) => {
    const raci = raciMap.get(o.functionKey);
    const member = resolveAssignedMember(o);
    const agentName = resolveComplianceAgent(o);
    const cmsUrl = buildCmsSearchUrl(o);

    return (
      <tr key={o.templateId} className="hover:bg-blue-50/35 transition-colors">
        {/* Obligation, Act & Criticality */}
        <td className="py-3 px-4 max-w-[250px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
              {o.templateId}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border ${criticalityPill(o.criticality)}`}
            >
              {o.criticality}
            </span>
            <span className="text-[10px] font-bold text-slate-500">{o.functionName}</span>
          </div>
          <div className="font-extrabold text-[#0C1B3A] mt-1 leading-snug">
            {o.complianceName}
          </div>
          <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{o.actAndRule}</div>
        </td>

        {/* Frequency (Monthly / Quarterly / Yearly) & ISO */}
        <td className="py-3 px-3 whitespace-nowrap">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${frequencyPillStyle(o.freqBucket)}`}
          >
            <Clock className="w-2.5 h-2.5" />
            {o.freqBucket}
          </span>
          <div className="text-[10px] font-semibold text-slate-600 mt-1">{o.frequency}</div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2457D6]">
            <Award className="w-2.5 h-2.5" /> {o.isoStandard}
          </span>
        </td>

        {/* Org Member & Roles (RACI) */}
        <td className="py-3 px-3 min-w-[175px]">
          <div className="flex items-center gap-1.5 font-extrabold text-[#0C1B3A]">
            <Users className="w-3.5 h-3.5 text-[#2457D6] shrink-0" />
            <span className="truncate max-w-[150px]">{member.name}</span>
          </div>
          <div className="text-[10px] text-slate-500 truncate max-w-[170px]">{member.roleTitle}</div>
          <div className="flex flex-wrap gap-1 mt-1">
            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#102D78] border border-blue-100 text-[9px] font-extrabold">
              R: {raci?.responsibleRole || "FO"}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[9px] font-extrabold">
              A: {raci?.accountableRole || "DH"}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200 text-[9px] font-bold">
              I: {raci?.informedRole || "CCO"}
            </span>
          </div>
        </td>

        {/* Escalation Levels (L1 → L2 → L3) */}
        <td className="py-3 px-3 min-w-[185px]">
          <div className="space-y-0.5 text-[10px]">
            <div className="flex items-center gap-1 text-[#102D78] font-bold">
              <span className="px-1 rounded bg-blue-100 text-[9px] font-extrabold">L1</span>
              <span className="truncate max-w-[140px]">
                {notifications.escalationL1Role || "Owner"} (Due)
              </span>
            </div>
            <div className="flex items-center gap-1 text-amber-800 font-bold">
              <span className="px-1 rounded bg-amber-100 text-[9px] font-extrabold">L2</span>
              <span className="truncate max-w-[140px]">
                {notifications.escalationL2Role || "Dept Head"} (+{notifications.escalationAfterDaysL2}d)
              </span>
            </div>
            <div className="flex items-center gap-1 text-rose-700 font-bold">
              <span className="px-1 rounded bg-rose-100 text-[9px] font-extrabold">L3</span>
              <span className="truncate max-w-[140px]">
                {notifications.escalationL3Role || "CCO"} (+{notifications.escalationAfterDaysL3}d)
              </span>
            </div>
          </div>
        </td>

        {/* Direct Links: CMS Library, Compliance Agent & Master Compliance */}
        <td className="py-3 px-3 whitespace-nowrap">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <a
                href={cmsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`Open "${o.complianceName}" in CMS Library`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-300 text-[10px] font-bold transition-colors"
              >
                <Globe className="w-3 h-3" />
                <span>CMS</span>
              </a>
              <button
                type="button"
                onClick={() => navigateToCompliancePortal("/grc/automation")}
                title={`Open ${agentName} in Compliance Agents`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-violet-50 text-violet-700 border border-slate-200 hover:border-violet-300 text-[10px] font-bold transition-colors"
              >
                <Bot className="w-3 h-3" />
                <span>Agent</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
                title="Open in Master Compliance"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EAF1FF] hover:bg-[#2457D6] text-[#102D78] hover:text-white border border-blue-200 text-[10px] font-bold transition-colors"
              >
                <BookMarked className="w-3 h-3" />
                <span>Master</span>
              </button>
            </div>
            <span className="text-[9px] font-semibold text-slate-400 pl-0.5">{agentName}</span>
          </div>
        </td>

        {/* Applicability Decision */}
        <td className="py-3 px-4 text-right whitespace-nowrap">
          <select
            value={o.applicabilityStatus}
            onChange={(e) =>
              setOverrides((prev) => ({
                ...prev,
                [o.templateId]: e.target.value as DiscoveredObligationItem["applicabilityStatus"],
              }))
            }
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold focus:outline-none ${
              o.applicabilityStatus === "Applicable"
                ? "bg-[#EAF1FF] border-blue-200 text-[#102D78]"
                : o.applicabilityStatus === "Conditional"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-slate-100 border-slate-200 text-slate-500"
            }`}
          >
            <option value="Applicable">Applicable</option>
            <option value="Conditional">Conditional</option>
            <option value="Not Applicable">Not Applicable</option>
          </select>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-5 text-left">
      {/* Header + Direct Ecosystem Links & Activate CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">
            8. Automated Compliance Discovery
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Master compliance register with periodicity (Monthly, Quarterly, Yearly), assigned org members, RACI roles, and L1→L3 escalation levels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={`${CMS_BASE_URL}/category/acts/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-700 text-slate-700 text-xs font-bold transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-600" />
            <span>CMS Library</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          <button
            type="button"
            onClick={() => navigateToCompliancePortal("/grc/automation")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-violet-300 hover:text-violet-700 text-slate-700 text-xs font-bold transition-colors"
          >
            <Bot className="w-3.5 h-3.5 text-violet-600" />
            <span>Compliance Agents</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </button>

          <button
            type="button"
            onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-blue-200 hover:bg-[#EAF1FF] text-[#102D78] text-xs font-bold transition-colors"
          >
            <BookMarked className="w-3.5 h-3.5 text-[#2457D6]" />
            <span>Master Compliance</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => onActivate(merged)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {saving ? "Activating..." : `Activate ${counts.applicable} Compliances`}
            </span>
          </button>
        </div>
      </div>

      {/* Activation Confirmation Strip */}
      {activatedAt && (
        <div className="p-3.5 rounded-2xl bg-[#EAF1FF] border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#102D78] font-bold">
            <CheckCircle2 className="w-4 h-4 text-[#2457D6]" />
            <span>
              Discovery Activated on {new Date(activatedAt).toLocaleString("en-IN")} ·{" "}
              {counts.applicable} obligations live.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateToCompliancePortal("/dashboard")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50"
            >
              <LayoutDashboard className="w-3 h-3" /> Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigateToCompliancePortal("/grc/workflows")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50"
            >
              <Workflow className="w-3 h-3" /> Workflows
            </button>
            <button
              type="button"
              onClick={() => navigateToCompliancePortal("/grc/schedules")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50"
            >
              <Calendar className="w-3 h-3" /> Calendar
            </button>
          </div>
        </div>
      )}

      {/* Periodicity (Monthly / Quarterly / Yearly) + Grouping & Filter Toolbar */}
      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3">
        {/* Frequency / Periodicity Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Periodicity:
            </span>
            <button
              type="button"
              onClick={() => setFilterFrequency("all")}
              className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                filterFrequency === "all"
                  ? "bg-[#102D78] text-white border-[#102D78]"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6]"
              }`}
            >
              All ({counts.total})
            </button>
            {(
              [
                "Monthly",
                "Quarterly",
                "Half-Yearly",
                "Yearly / Annual",
                "Event / Renewal",
              ] as FrequencyBucket[]
            ).map((bucket) => (
              <button
                key={bucket}
                type="button"
                onClick={() => setFilterFrequency(bucket)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-all tabular-nums ${
                  filterFrequency === bucket
                    ? "bg-[#102D78] text-white border-[#102D78]"
                    : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                {bucket} ({counts.byFreq[bucket]})
              </button>
            ))}
          </div>

          {/* View Switcher: By Frequency / By Function / Master Table */}
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-bold self-start">
            <button
              type="button"
              onClick={() => setViewMode("frequency")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors ${
                viewMode === "frequency"
                  ? "bg-[#102D78] text-white"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>By Frequency</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("function")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors ${
                viewMode === "function"
                  ? "bg-[#102D78] text-white"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>By Function</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors ${
                viewMode === "table"
                  ? "bg-[#102D78] text-white"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Master Table</span>
            </button>
          </div>
        </div>

        {/* Search + Function + Applicability Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search compliance, Act, member, role, ISO..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </div>

          <select
            value={filterFunction}
            onChange={(e) => setFilterFunction(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
          >
            <option value="all">All Functions ({functionNames.length})</option>
            {functionNames.map((fn) => (
              <option key={fn} value={fn}>
                {fn}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
          >
            <option value="all">All Decisions ({counts.total})</option>
            <option value="Applicable">Applicable ({counts.applicable})</option>
            <option value="Conditional">Conditional ({counts.conditional})</option>
            <option value="Not Applicable">Not Applicable ({counts.na})</option>
          </select>
        </div>
      </div>

      {/* MASTER COMPLIANCE LIST (GROUPED BY FREQUENCY OR FUNCTION, OR FLAT TABLE) */}
      {viewMode !== "table" ? (
        <div className="space-y-3">
          {groupedEntries.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-500">
              No compliance obligations match your current filter.
            </div>
          ) : (
            groupedEntries.map(([groupLabel, items]) => {
              const isCollapsed = Boolean(collapsedGroups[groupLabel]);
              const critCount = items.filter((i) => i.criticality === "Critical").length;
              const appCount = items.filter((i) => i.applicabilityStatus === "Applicable").length;

              return (
                <div
                  key={groupLabel}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(groupLabel)}
                    className="w-full px-4 py-3 bg-gradient-to-r from-[#F8FAFF] to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-[#2457D6]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#2457D6]" />
                      )}
                      {viewMode === "frequency" ? (
                        <Clock className="w-4 h-4 text-[#102D78]" />
                      ) : (
                        <Layers className="w-4 h-4 text-[#102D78]" />
                      )}
                      <span className="text-xs font-black text-[#0C1B3A]">
                        {viewMode === "frequency" ? `${groupLabel} Compliances` : groupLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] border border-blue-200 text-[10px] font-extrabold tabular-nums">
                        {items.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      {critCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
                          <ShieldAlert className="w-3 h-3" />
                          {critCount} Critical
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                        {appCount}/{items.length} Applicable
                      </span>
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-500">
                          <tr>
                            <th className="py-2.5 px-4">Obligation &amp; Statutory Act</th>
                            <th className="py-2.5 px-3">Frequency &amp; ISO</th>
                            <th className="py-2.5 px-3">Org Member &amp; Roles</th>
                            <th className="py-2.5 px-3">Escalation Levels</th>
                            <th className="py-2.5 px-3">CMS / Agents / Master</th>
                            <th className="py-2.5 px-4 text-right">Decision</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {items.map((o) => renderObligationRow(o))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Obligation &amp; Statutory Act</th>
                  <th className="py-3 px-3">Frequency &amp; ISO</th>
                  <th className="py-3 px-3">Org Member &amp; Roles</th>
                  <th className="py-3 px-3">Escalation Levels</th>
                  <th className="py-3 px-3">CMS / Agents / Master</th>
                  <th className="py-3 px-4 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 font-semibold">
                      No compliance obligations match your current filter.
                    </td>
                  </tr>
                ) : (
                  visible.map((o) => renderObligationRow(o))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
