// src/components/setup/ComplianceDiscoveryStep.tsx
// Module 8: Master Compliance Discovery Hub — Organizes discovered obligations like Master Compliance
// (Grouped by Function or Flat Table) with live connections to GOVENICS CMS, Compliance AI Agents, and Compliance App.

import { useMemo, useState } from "react";
import { navigateToCompliancePortal } from "@/utils/compliancePortalHandoff";
import type { DiscoveredObligationItem } from "@/hooks/useOrganizationSetup";
import {
  Sparkles,
  CheckCircle2,
  Search,
  Award,
  Calendar,
  BookMarked,
  LayoutDashboard,
  Bot,
  ExternalLink,
  Layers,
  List,
  FolderKanban,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  Globe,
  Workflow,
} from "lucide-react";

interface Props {
  discovered: DiscoveredObligationItem[];
  activatedAt?: string;
  saving: boolean;
  onActivate: (obligations: DiscoveredObligationItem[]) => Promise<boolean>;
}

const CMS_BASE_URL = "https://cms.govenics.com";

function resolveComplianceAgent(o: DiscoveredObligationItem): {
  name: string;
  shortName: string;
} {
  const text = `${o.functionKey} ${o.functionName} ${o.complianceName} ${o.actAndRule}`.toLowerCase();
  if (/licens|cea|permit|registration|factory act|establishment/.test(text)) {
    return { name: "Licensing & Permits AI Agent", shortName: "Licensing Agent" };
  }
  if (/bmw|waste|spcb|pollution|etp|stp|environment|esg|ehs/.test(text)) {
    return { name: "EHS & Environmental AI Agent", shortName: "EHS / BMW Agent" };
  }
  if (/pharm|drug|ndps|narcotic|blood|transfusion/.test(text)) {
    return { name: "Pharmacy & Controlled Drugs Agent", shortName: "Pharmacy Agent" };
  }
  if (/aerb|pcpndt|radiation|equipment|calibration|lab|nabl|diagnostic/.test(text)) {
    return { name: "Diagnostics & Equipment QA Agent", shortName: "Diagnostics Agent" };
  }
  if (/ipc|hai|infection|ot|icu|clinical|patient|nabh|surgical/.test(text)) {
    return { name: "Clinical Governance & NABH Agent", shortName: "Clinical Agent" };
  }
  if (/fire|building|lift|electrical|boiler|peso|safety|disaster/.test(text)) {
    return { name: "Fire & Infrastructure Safety Agent", shortName: "Fire & Safety Agent" };
  }
  if (/dpdp|privacy|cyber|cert-in|abdm|ehr|it|data|records/.test(text)) {
    return { name: "DPDP Privacy & Cyber AI Agent", shortName: "Privacy & IT Agent" };
  }
  if (/gst|tax|tds|finance|account|audit|roc|mca/.test(text)) {
    return { name: "Taxation & Statutory Filing Agent", shortName: "Tax & Finance Agent" };
  }
  if (/labour|hr|epf|esic|posh|clra|wage|staff|credential/.test(text)) {
    return { name: "Labour, HR & Credentials Agent", shortName: "HR & Labour Agent" };
  }
  return { name: "Regulatory Intelligence AI Agent", shortName: "GRC AI Agent" };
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
  const [filterFunction, setFilterFunction] = useState<string>("all");
  const [filterCriticality, setFilterCriticality] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grouped" | "table">("grouped");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const merged = useMemo(
    () =>
      discovered.map((o) => ({
        ...o,
        applicabilityStatus: overrides[o.templateId] || o.applicabilityStatus,
      })),
    [discovered, overrides]
  );

  const functionNames = useMemo(() => {
    const set = new Set<string>();
    for (const o of merged) set.add(o.functionName);
    return Array.from(set).sort();
  }, [merged]);

  const counts = useMemo(() => {
    const isoSet = new Set<string>();
    const agentSet = new Set<string>();
    let applicable = 0;
    let conditional = 0;
    let na = 0;
    let critical = 0;
    let high = 0;

    for (const o of merged) {
      if (o.applicabilityStatus === "Applicable") applicable += 1;
      else if (o.applicabilityStatus === "Conditional") conditional += 1;
      else na += 1;

      if (o.criticality === "Critical") critical += 1;
      else if (o.criticality === "High") high += 1;

      if (o.isoStandard) isoSet.add(o.isoStandard);
      agentSet.add(resolveComplianceAgent(o).shortName);
    }

    return {
      total: merged.length,
      applicable,
      conditional,
      na,
      critical,
      high,
      isoCount: isoSet.size,
      agentCount: agentSet.size,
    };
  }, [merged]);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return merged.filter((o) => {
      if (filterStatus !== "all" && o.applicabilityStatus !== filterStatus) return false;
      if (filterFunction !== "all" && o.functionName !== filterFunction) return false;
      if (filterCriticality !== "all" && o.criticality !== filterCriticality) return false;
      if (q) {
        const agent = resolveComplianceAgent(o);
        const hay = `${o.templateId} ${o.complianceName} ${o.actAndRule} ${o.functionName} ${o.isoStandard} ${agent.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [merged, filterStatus, filterFunction, filterCriticality, searchQuery]);

  const groupedByFunction = useMemo(() => {
    const map = new Map<string, DiscoveredObligationItem[]>();
    for (const o of visible) {
      const key = o.functionName || "General Compliance";
      const list = map.get(key) || [];
      list.push(o);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [visible]);

  const toggleGroup = (fnName: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [fnName]: !prev[fnName] }));
  };

  const renderObligationRow = (o: DiscoveredObligationItem) => {
    const agent = resolveComplianceAgent(o);
    const cmsUrl = buildCmsSearchUrl(o);

    return (
      <tr key={o.templateId} className="hover:bg-blue-50/35 transition-colors">
        <td className="py-3 px-4 max-w-[270px]">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
              {o.templateId}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border ${criticalityPill(o.criticality)}`}
            >
              {o.criticality}
            </span>
          </div>
          <div className="font-extrabold text-[#0C1B3A] mt-1 leading-snug">
            {o.complianceName}
          </div>
          <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{o.actAndRule}</div>
        </td>

        {viewMode === "table" && (
          <td className="py-3 px-3 whitespace-nowrap font-bold text-[#102D78]">
            {o.functionName}
          </td>
        )}

        <td className="py-3 px-3 whitespace-nowrap">
          <div className="font-bold text-slate-700">{o.frequency}</div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2457D6]">
            <Award className="w-2.5 h-2.5" /> {o.isoStandard}
          </span>
        </td>

        <td className="py-3 px-3 whitespace-nowrap">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
            <Bot className="w-3 h-3 text-indigo-600 shrink-0" />
            <span>{agent.shortName}</span>
          </span>
        </td>

        <td className="py-3 px-3 whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <a
              href={cmsUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Search "${o.complianceName}" in GOVENICS CMS`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-300 text-[10px] font-bold transition-colors"
            >
              <Globe className="w-3 h-3" />
              <span>CMS</span>
            </a>

            <button
              type="button"
              onClick={() => navigateToCompliancePortal("/grc/automation")}
              title={`Open ${agent.name} in Compliance Portal`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-violet-50 text-violet-700 border border-slate-200 hover:border-violet-300 text-[10px] font-bold transition-colors"
            >
              <Bot className="w-3 h-3" />
              <span>Agent</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
              title="Open in Master Compliance App"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EAF1FF] hover:bg-[#2457D6] text-[#102D78] hover:text-white border border-blue-200 text-[10px] font-bold transition-colors"
            >
              <BookMarked className="w-3 h-3" />
              <span>App</span>
            </button>
          </div>
        </td>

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
      {/* Header + Activate CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">
            8. Master Compliance Discovery Hub
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Organized Master Compliance register connected directly to GOVENICS CMS, Compliance AI Agents, and the Compliance Portal.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => onActivate(merged)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold shadow-sm hover:opacity-95 disabled:opacity-50 shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {saving ? "Activating..." : `Activate ${counts.applicable} Applicable Compliances`}
          </span>
        </button>
      </div>

      {/* Connected GOVENICS Ecosystem Strip: CMS + Compliance Agents + Compliance App */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <a
          href={`${CMS_BASE_URL}/category/acts/`}
          target="_blank"
          rel="noopener noreferrer"
          className="group p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-white border border-indigo-200/80 hover:border-indigo-400 transition-all flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#0C1B3A] flex items-center gap-1.5">
                <span>GOVENICS CMS Library</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Acts, Guides, SOPs &amp; Regulatory Updates
              </div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-indigo-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </a>

        <button
          type="button"
          onClick={() => navigateToCompliancePortal("/grc/automation")}
          className="group text-left p-3.5 rounded-2xl bg-gradient-to-br from-violet-50/80 to-white border border-violet-200/80 hover:border-violet-400 transition-all flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#0C1B3A] flex items-center gap-1.5">
                <span>Compliance AI Agents</span>
                <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 text-[9px] font-extrabold tabular-nums">
                  {counts.agentCount} Active
                </span>
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Automated monitoring, extraction &amp; CAPA
              </div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-violet-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
          className="group text-left p-3.5 rounded-2xl bg-gradient-to-br from-blue-50/90 to-white border border-blue-200/90 hover:border-[#2457D6] transition-all flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] text-[#2457D6] flex items-center justify-center shrink-0">
              <BookMarked className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#0C1B3A] flex items-center gap-1.5">
                <span>Master Compliance App</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Full register, workflows &amp; evidence vault
              </div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-[#2457D6] group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>
      </div>

      {/* Master Compliance KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Total Compliances
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{counts.total}</span>
            <span className="text-[11px] font-semibold text-slate-500">
              across {functionNames.length} functions
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Applicable &amp; Active
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-emerald-700 tabular-nums">
              {counts.applicable}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              {counts.conditional > 0 ? `+ ${counts.conditional} conditional` : "ready to activate"}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Critical &amp; High Risk
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-black text-rose-700 tabular-nums">{counts.critical}</span>
            <span className="text-[11px] font-semibold text-slate-500">
              Critical · {counts.high} High
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            ISO &amp; AI Agent Coverage
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#102D78] tabular-nums">
              {counts.isoCount} ISO
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              · {counts.agentCount} AI Agents
            </span>
          </div>
        </div>
      </div>

      {/* Activation Confirmation Strip */}
      {activatedAt && (
        <div className="p-3.5 rounded-2xl bg-[#EAF1FF] border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#102D78] font-bold">
            <CheckCircle2 className="w-4 h-4 text-[#2457D6]" />
            <span>
              Master Compliance Activated on {new Date(activatedAt).toLocaleString("en-IN")} ·{" "}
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
              onClick={() => navigateToCompliancePortal("/grc/master-compliance")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50"
            >
              <BookMarked className="w-3 h-3" /> Master Compliance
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

      {/* Master Compliance Filter, Grouping & Search Toolbar */}
      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Applicability Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "all" as const, label: `All (${counts.total})` },
              { id: "Applicable" as const, label: `Applicable (${counts.applicable})` },
              { id: "Conditional" as const, label: `Conditional (${counts.conditional})` },
              { id: "Not Applicable" as const, label: `Not Applicable (${counts.na})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterStatus(f.id)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                  filterStatus === f.id
                    ? "bg-[#102D78] text-white border-[#102D78]"
                    : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Master Grouped vs Flat Table */}
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-bold self-start">
            <button
              type="button"
              onClick={() => setViewMode("grouped")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                viewMode === "grouped"
                  ? "bg-[#102D78] text-white"
                  : "text-slate-600 hover:text-[#102D78]"
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Grouped by Function</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search obligation, Act, ISO, or AI Agent..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </div>

          <select
            value={filterFunction}
            onChange={(e) => setFilterFunction(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
          >
            <option value="all">All Compliance Functions ({functionNames.length})</option>
            {functionNames.map((fn) => (
              <option key={fn} value={fn}>
                {fn}
              </option>
            ))}
          </select>

          <select
            value={filterCriticality}
            onChange={(e) => setFilterCriticality(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
          >
            <option value="all">All Criticality Levels</option>
            <option value="Critical">Critical Risk Only</option>
            <option value="High">High Risk Only</option>
            <option value="Medium">Medium Risk Only</option>
            <option value="Low">Low Risk Only</option>
          </select>
        </div>
      </div>

      {/* VIEW 1: GROUPED BY FUNCTION (MASTER COMPLIANCE REGISTER) */}
      {viewMode === "grouped" ? (
        <div className="space-y-3">
          {groupedByFunction.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-500">
              No compliance obligations match your current filter.
            </div>
          ) : (
            groupedByFunction.map(([fnName, items]) => {
              const isCollapsed = Boolean(collapsedGroups[fnName]);
              const critCount = items.filter((i) => i.criticality === "Critical").length;
              const appCount = items.filter((i) => i.applicabilityStatus === "Applicable").length;

              return (
                <div
                  key={fnName}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(fnName)}
                    className="w-full px-4 py-3 bg-gradient-to-r from-[#F8FAFF] to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-[#2457D6]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#2457D6]" />
                      )}
                      <Layers className="w-4 h-4 text-[#102D78]" />
                      <span className="text-xs font-black text-[#0C1B3A]">{fnName}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] border border-blue-200 text-[10px] font-extrabold tabular-nums">
                        {items.length} {items.length === 1 ? "Obligation" : "Obligations"}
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
                            <th className="py-2.5 px-3">Compliance AI Agent</th>
                            <th className="py-2.5 px-3">Connected Ecosystem</th>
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
        /* VIEW 2: FLAT MASTER TABLE */
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Obligation &amp; Statutory Act</th>
                  <th className="py-3 px-3">Function</th>
                  <th className="py-3 px-3">Frequency &amp; ISO</th>
                  <th className="py-3 px-3">Compliance AI Agent</th>
                  <th className="py-3 px-3">Connected Ecosystem</th>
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
