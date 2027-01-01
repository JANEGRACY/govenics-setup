// src/components/setup/ComplianceDiscoveryStep.tsx
// Module 8: Compliance Discovery — Crisp Master Compliance table organized by Frequency
// (Monthly, Quarterly, Half-Yearly, Yearly/Annual), with Org Members, RACI Roles,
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

    return { name: "Unassigned", roleTitle: "Assign in Master Data" };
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

  const activeFreqBuckets = useMemo(() => {
    const all: FrequencyBucket[] = [
      "Monthly",
      "Quarterly",
      "Half-Yearly",
      "Yearly / Annual",
      "Event / Renewal",
    ];
    return all.filter((b) => counts.byFreq[b] > 0);
  }, [counts.byFreq]);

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

  const renderTableHead = () => (
    <thead className="bg-slate-50/90 border-b border-slate-200/90 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
      <tr>
        <th className="py-3 pl-4 pr-3 w-[27%] text-left">Obligation &amp; Statutory Act</th>
        <th className="py-3 px-2.5 w-[13%] text-left">Frequency &amp; ISO</th>
        <th className="py-3 px-2.5 w-[17%] text-left">Org Member &amp; Roles</th>
        <th className="py-3 px-2.5 w-[17%] text-left">Escalation Levels</th>
        <th className="py-3 px-2.5 w-[14%] text-left">CMS / Agents / Master</th>
        <th className="py-3 pl-2.5 pr-4 w-[12%] text-right">Decision</th>
      </tr>
    </thead>
  );

  const renderObligationRow = (o: (typeof merged)[number]) => {
    const raci = raciMap.get(o.functionKey);
    const member = resolveAssignedMember(o);
    const agentName = resolveComplianceAgent(o);
    const cmsUrl = buildCmsSearchUrl(o);

    return (
      <tr key={o.templateId} className="hover:bg-blue-50/35 transition-colors">
        {/* Col 1: Obligation, Act, Function & Criticality */}
        <td className="py-3.5 pl-4 pr-3 align-top">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-blue-50/90 px-1.5 py-0.5 rounded border border-blue-200/80 leading-none">
              {o.templateId}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border leading-none ${criticalityPill(o.criticality)}`}
            >
              {o.criticality}
            </span>
            <span className="text-[10px] font-bold text-slate-500 truncate max-w-[115px]">
              {o.functionName}
            </span>
          </div>
          <div className="text-[12px] font-extrabold text-[#0C1B3A] leading-snug line-clamp-2">
            {o.complianceName}
          </div>
          <div className="text-[10px] text-slate-500 line-clamp-1 mt-1" title={o.actAndRule}>
            {o.actAndRule}
          </div>
        </td>

        {/* Col 2: Frequency & ISO */}
        <td className="py-3.5 px-2.5 align-top">
          <div className="space-y-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border leading-none ${frequencyPillStyle(o.freqBucket)}`}
            >
              <Clock className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{o.freqBucket}</span>
            </span>
            <div className="text-[11px] font-semibold text-slate-700 leading-tight">
              {o.frequency}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2457D6]">
              <Award className="w-3 h-3 shrink-0" />
              <span className="truncate">{o.isoStandard}</span>
            </div>
          </div>
        </td>

        {/* Col 3: Org Member & RACI Roles */}
        <td className="py-3.5 px-2.5 align-top">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#2457D6] shrink-0" />
              <span className="text-[11px] font-extrabold text-[#0C1B3A] truncate" title={member.name}>
                {member.name}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 truncate" title={member.roleTitle}>
              {member.roleTitle}
            </div>
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#102D78] border border-blue-200/80 text-[9px] font-extrabold leading-none">
                R: {raci?.responsibleRole || "FO"}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[9px] font-extrabold leading-none">
                A: {raci?.accountableRole || "DH"}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200 text-[9px] font-bold leading-none">
                I: {raci?.informedRole || "CCO"}
              </span>
            </div>
          </div>
        </td>

        {/* Col 4: Escalation Levels (L1 → L2 → L3) */}
        <td className="py-3.5 px-2.5 align-top">
          <div className="space-y-1 text-[10px]">
            <div className="grid grid-cols-[24px_1fr] items-center gap-1.5">
              <span className="text-center py-0.5 rounded bg-blue-50 text-[#102D78] border border-blue-200/80 text-[9px] font-extrabold leading-none">
                L1
              </span>
              <span
                className="font-semibold text-slate-700 truncate"
                title={`${notifications.escalationL1Role || "Owner"} (Due)`}
              >
                {notifications.escalationL1Role || "Owner"} <span className="text-slate-400">(Due)</span>
              </span>
            </div>
            <div className="grid grid-cols-[24px_1fr] items-center gap-1.5">
              <span className="text-center py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-extrabold leading-none">
                L2
              </span>
              <span
                className="font-semibold text-slate-700 truncate"
                title={`${notifications.escalationL2Role || "Dept Head"} (+${notifications.escalationAfterDaysL2}d)`}
              >
                {notifications.escalationL2Role || "Dept Head"}{" "}
                <span className="text-amber-700 font-bold">(+{notifications.escalationAfterDaysL2}d)</span>
              </span>
            </div>
            <div className="grid grid-cols-[24px_1fr] items-center gap-1.5">
              <span className="text-center py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-extrabold leading-none">
                L3
              </span>
              <span
                className="font-semibold text-slate-700 truncate"
                title={`${notifications.escalationL3Role || "CCO"} (+${notifications.escalationAfterDaysL3}d)`}
              >
                {notifications.escalationL3Role || "CCO"}{" "}
                <span className="text-rose-600 font-bold">(+{notifications.escalationAfterDaysL3}d)</span>
              </span>
            </div>
          </div>
        </td>

        {/* Col 5: Direct Links (CMS / Agent / Master) */}
        <td className="py-3.5 px-2.5 align-top">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1">
              <a
                href={cmsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`Open "${o.complianceName}" in CMS Library`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-300 text-[10px] font-bold transition-colors leading-none"
              >
                <Globe className="w-2.5 h-2.5 shrink-0" />
                <span>CMS</span>
              </a>
              <button
                type="button"
                onClick={() => navigateToCompliancePortal("/grc/automation")}
                title={`Open ${agentName} in Compliance Agents`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white hover:bg-violet-50 text-violet-700 border border-slate-200 hover:border-violet-300 text-[10px] font-bold transition-colors leading-none"
              >
                <Bot className="w-2.5 h-2.5 shrink-0" />
                <span>Agent</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
                title="Open in Master Compliance"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EAF1FF] hover:bg-[#2457D6] text-[#102D78] hover:text-white border border-blue-200 text-[10px] font-bold transition-colors leading-none"
              >
                <BookMarked className="w-2.5 h-2.5 shrink-0" />
                <span>Master</span>
              </button>
            </div>
            <div className="text-[10px] font-semibold text-slate-400 truncate" title={agentName}>
              {agentName}
            </div>
          </div>
        </td>

        {/* Col 6: Applicability Decision */}
        <td className="py-3.5 pl-2.5 pr-4 align-top text-right">
          <select
            value={o.applicabilityStatus}
            onChange={(e) =>
              setOverrides((prev) => ({
                ...prev,
                [o.templateId]: e.target.value as DiscoveredObligationItem["applicabilityStatus"],
              }))
            }
            className={`w-full max-w-[116px] px-2 py-1.5 rounded-lg border text-[11px] font-extrabold focus:outline-none cursor-pointer ${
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
    <div className="space-y-4 text-left">
      {/* Clean Two-Row Header: Title + Direct Ecosystem Links & Activate CTA */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-lg font-black text-[#0C1B3A]">
              8. Automated Compliance Discovery
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Master compliance register organized by periodicity (Monthly, Quarterly, Yearly) with org members, RACI roles, and L1→L3 escalation levels.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => onActivate(merged)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold shadow-sm hover:opacity-95 disabled:opacity-50 shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {saving ? "Activating..." : `Activate ${counts.applicable} Compliances`}
            </span>
          </button>
        </div>

        {/* Direct Links Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-0.5">
            Connected Portals:
          </span>
          <a
            href={`${CMS_BASE_URL}/category/acts/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-700 hover:text-indigo-700 text-[11px] font-bold transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-600" />
            <span>CMS Library</span>
            <ExternalLink className="w-3 h-3 opacity-55" />
          </a>

          <button
            type="button"
            onClick={() => navigateToCompliancePortal("/grc/automation")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-violet-300 hover:bg-violet-50/40 text-slate-700 hover:text-violet-700 text-[11px] font-bold transition-colors"
          >
            <Bot className="w-3.5 h-3.5 text-violet-600" />
            <span>Compliance Agents</span>
            <ExternalLink className="w-3 h-3 opacity-55" />
          </button>

          <button
            type="button"
            onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF1FF]/70 border border-blue-200 hover:bg-[#EAF1FF] text-[#102D78] text-[11px] font-bold transition-colors"
          >
            <BookMarked className="w-3.5 h-3.5 text-[#2457D6]" />
            <span>Master Compliance</span>
            <ExternalLink className="w-3 h-3 opacity-65" />
          </button>
        </div>
      </div>

      {/* Activation Confirmation Strip */}
      {activatedAt && (
        <div className="px-4 py-3 rounded-xl bg-[#EAF1FF] border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#102D78] font-bold">
            <CheckCircle2 className="w-4 h-4 text-[#2457D6] shrink-0" />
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

      {/* Neat Unified Filter & View Toolbar */}
      <div className="p-3.5 rounded-2xl bg-slate-50/85 border border-slate-200/90 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          {/* Periodicity Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Periodicity:
            </span>
            <button
              type="button"
              onClick={() => setFilterFrequency("all")}
              className={`px-2.5 py-1.5 rounded-lg font-bold border whitespace-nowrap transition-all tabular-nums ${
                filterFrequency === "all"
                  ? "bg-[#102D78] text-white border-[#102D78] shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6]"
              }`}
            >
              All ({counts.total})
            </button>
            {activeFreqBuckets.map((bucket) => (
              <button
                key={bucket}
                type="button"
                onClick={() => setFilterFrequency(bucket)}
                className={`px-2.5 py-1.5 rounded-lg font-bold border whitespace-nowrap transition-all tabular-nums ${
                  filterFrequency === bucket
                    ? "bg-[#102D78] text-white border-[#102D78] shadow-2xs"
                    : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                {bucket} ({counts.byFreq[bucket]})
              </button>
            ))}
          </div>

          {/* Crisp Single-Line View Switcher */}
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-bold self-start shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("frequency")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                viewMode === "frequency"
                  ? "bg-[#102D78] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>By Frequency</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("function")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                viewMode === "function"
                  ? "bg-[#102D78] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5 shrink-0" />
              <span>By Function</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                viewMode === "table"
                  ? "bg-[#102D78] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" />
              <span>Master Table</span>
            </button>
          </div>
        </div>

        {/* Search + Function + Applicability Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
          <div className="relative md:col-span-6">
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
            className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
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
            className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
          >
            <option value="all">All Decisions ({counts.total})</option>
            <option value="Applicable">Applicable ({counts.applicable})</option>
            <option value="Conditional">Conditional ({counts.conditional})</option>
            <option value="Not Applicable">Not Applicable ({counts.na})</option>
          </select>
        </div>
      </div>

      {/* MASTER COMPLIANCE TABLES */}
      {viewMode !== "table" ? (
        <div className="space-y-3.5">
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
                    className="w-full px-4 py-3 bg-gradient-to-r from-[#F8FAFF] via-white to-[#F8FAFF] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-blue-50/40 transition-colors"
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
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
                          <ShieldAlert className="w-3 h-3" />
                          {critCount} Critical
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                        {appCount}/{items.length} Applicable
                      </span>
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[860px] table-fixed text-left text-xs border-collapse">
                        {renderTableHead()}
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
          <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
            <table className="w-full min-w-[860px] table-fixed text-left text-xs border-collapse">
              {renderTableHead()}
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
