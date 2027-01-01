// src/components/setup/BusinessProcessStep.tsx
// Module 3: Business Process Setup — Operational applicability triggers driving Compliance Discovery,
// with category/status filters, risk & frequency configuration, department/owner/facility mapping,
// custom process builder, and live compliance impact preview.

import { useMemo, useState } from "react";
import type {
  BusinessProcessItem,
  DepartmentItem,
  EmployeeItem,
  FacilityItem,
} from "@/hooks/useOrganizationSetup";
import {
  CheckCircle2,
  Circle,
  Sliders,
  Search,
  Plus,
  Trash2,
  Settings,
  ShieldAlert,
  Clock,
  Sparkles,
  Building,
  UserCheck,
  FileText,
  CheckCheck,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface Props {
  industryMode: "healthcare" | "factory" | "other";
  processes: BusinessProcessItem[];
  facilities: FacilityItem[];
  departments: DepartmentItem[];
  employees: EmployeeItem[];
  onChange: (next: BusinessProcessItem[]) => void;
}

type RiskLevel = "Critical" | "High" | "Medium" | "Low";
type ReviewFreq = "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Annual";

const RISK_STYLES: Record<RiskLevel, string> = {
  Critical: "bg-rose-50 text-rose-700 border-rose-200",
  High: "bg-amber-50 text-amber-800 border-amber-200",
  Medium: "bg-blue-50 text-[#102D78] border-blue-200",
  Low: "bg-slate-100 text-slate-600 border-slate-200",
};

export function BusinessProcessStep({
  industryMode,
  processes,
  facilities,
  departments,
  employees,
  onChange,
}: Props) {
  const isHc = industryMode === "healthcare";

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Inactive">("All");
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Custom Process Builder state
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState(isHc ? "Clinical" : "Operations");
  const [newDesc, setNewDesc] = useState("");
  const [newRisk, setNewRisk] = useState<RiskLevel>("High");
  const [newFreq, setNewFreq] = useState<ReviewFreq>("Monthly");
  const [newAreas, setNewAreas] = useState("");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of processes) set.add(p.category);
    return Array.from(set);
  }, [processes]);

  const activeProcesses = useMemo(() => processes.filter((p) => p.isActive), [processes]);

  const triggeredAreas = useMemo(() => {
    const set = new Set<string>();
    for (const p of activeProcesses) {
      for (const a of p.triggersComplianceAreas) set.add(a);
    }
    return Array.from(set);
  }, [activeProcesses]);

  const criticalHighCount = useMemo(
    () =>
      activeProcesses.filter(
        (p) => (p.riskLevel || "High") === "Critical" || (p.riskLevel || "High") === "High"
      ).length,
    [activeProcesses]
  );

  const ownedCount = useMemo(
    () => activeProcesses.filter((p) => Boolean(p.ownerName?.trim() || p.ownerDepartment?.trim())).length,
    [activeProcesses]
  );

  const filteredProcesses = useMemo(() => {
    return processes.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (statusFilter === "Active" && !p.isActive) return false;
      if (statusFilter === "Inactive" && p.isActive) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.processCode} ${p.processName} ${p.category} ${p.description} ${p.triggersComplianceAreas.join(" ")} ${p.ownerName || ""} ${p.ownerDepartment || ""}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [processes, categoryFilter, statusFilter, searchQuery]);

  const updateProcess = (code: string, patch: Partial<BusinessProcessItem>) => {
    onChange(processes.map((p) => (p.processCode === code ? { ...p, ...patch } : p)));
  };

  const toggleProcess = (code: string) => {
    onChange(
      processes.map((p) => (p.processCode === code ? { ...p, isActive: !p.isActive } : p))
    );
  };

  const toggleFacilityForProcess = (proc: BusinessProcessItem, facId: string) => {
    const current = proc.applicableFacilityIds || facilities.map((f) => f.id);
    const exists = current.includes(facId);
    const next = exists ? current.filter((id) => id !== facId) : [...current, facId];
    updateProcess(proc.processCode, { applicableFacilityIds: next });
  };

  const handleEnableAll = () => {
    onChange(processes.map((p) => ({ ...p, isActive: true })));
  };

  const handleResetDefaults = () => {
    onChange(
      processes.map((p) => ({
        ...p,
        isActive: !["HC-BLOOD", "MFG-EXPORT", "MFG-CHEM"].includes(p.processCode),
      }))
    );
  };

  const handleAddCustomProcess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const prefix = isHc ? "HC-CUST" : "OP-CUST";
    const generatedCode =
      newCode.trim().toUpperCase() || `${prefix}-${String(processes.length + 1).padStart(2, "0")}`;
    const areas = newAreas
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const created: BusinessProcessItem = {
      processCode: generatedCode,
      processName: newName.trim(),
      category: newCategory.trim() || (isHc ? "Clinical" : "Operations"),
      description:
        newDesc.trim() ||
        "Custom operational workflow configured for statutory applicability & audit tracking.",
      isActive: true,
      triggersComplianceAreas: areas.length > 0 ? areas : ["Custom Compliance"],
      riskLevel: newRisk,
      reviewFrequency: newFreq,
      ownerDepartment: departments[0]?.departmentName || "",
      ownerName: employees[0]?.fullName || "",
      applicableFacilityIds: facilities.map((f) => f.id),
      isCustom: true,
    };

    onChange([created, ...processes]);
    setExpandedCode(created.processCode);
    setNewCode("");
    setNewName("");
    setNewDesc("");
    setNewAreas("");
    setShowAddForm(false);
  };

  const removeCustomProcess = (code: string) => {
    onChange(processes.filter((p) => p.processCode !== code));
    if (expandedCode === code) setExpandedCode(null);
  };

  return (
    <div className="space-y-5 text-left">
      {/* Header + Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">3. Business Process Setup</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Toggle operational activities, assign process owners &amp; risk levels, and add custom workflows to drive automated Compliance Discovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleEnableAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#2457D6] text-slate-700 hover:text-[#102D78] text-xs font-bold transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#2457D6]" />
            <span>Enable All</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 text-slate-600 text-xs font-bold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Recommended</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 shadow-xs transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Process</span>
          </button>
        </div>
      </div>

      {/* Live Telemetry Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Active Triggers
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">
              {activeProcesses.length}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              of {processes.length} processes
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Compliance Domains
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#102D78] tabular-nums">
              {triggeredAreas.length}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">areas unlocked</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Critical / High Risk
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-amber-700 tabular-nums">
              {criticalHighCount}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">priority workflows</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Assigned Owners
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-emerald-700 tabular-nums">
              {ownedCount}/{activeProcesses.length}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">mapped to dept/lead</span>
          </div>
        </div>
      </div>

      {/* Inline Add Custom Process Builder */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustomProcess}
          className="p-5 rounded-2xl bg-blue-50/55 border border-blue-200 space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-[#102D78] flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-[#2457D6]" />
              Create Custom Operational Process Trigger
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[11px] font-bold text-slate-500 hover:text-[#0C1B3A]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="lg:col-span-2 space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-600">Process Name *</span>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={
                  isHc
                    ? "e.g., Tele-ICU & Remote Patient Monitoring"
                    : "e.g., Captive Solar Power & Net Metering"
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-600">Process Code</span>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder={isHc ? "e.g., HC-TELEICU" : "e.g., MFG-SOLAR"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-600">Category</span>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="e.g., Clinical / EHS / IT"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              />
            </label>

            <label className="lg:col-span-2 space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-600">Description</span>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Operational scope & regulatory context..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-600">Risk Level</span>
              <select
                value={newRisk}
                onChange={(e) => setNewRisk(e.target.value as RiskLevel)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-600">Review Frequency</span>
              <select
                value={newFreq}
                onChange={(e) => setNewFreq(e.target.value as ReviewFreq)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annual">Annual</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <input
              type="text"
              value={newAreas}
              onChange={(e) => setNewAreas(e.target.value)}
              placeholder="Triggered compliance areas (comma-separated, e.g., NABH, DPDP Privacy, Fire Safety)"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#102D78] hover:bg-[#0C1B3A] text-white font-extrabold transition-colors shrink-0"
            >
              Add Process
            </button>
          </div>
        </form>
      )}

      {/* Search + Category & Status Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search process name, code, or compliance area..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          {(["All", "Active", "Inactive"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-lg border transition-colors ${
                statusFilter === st
                  ? "bg-[#102D78] text-white border-[#102D78]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#2457D6]"
              }`}
            >
              {st}
            </button>
          ))}

          <span className="h-4 w-px bg-slate-200 mx-1 hidden sm:inline-block" />

          <button
            type="button"
            onClick={() => setCategoryFilter("All")}
            className={`px-2.5 py-1 rounded-lg border transition-colors ${
              categoryFilter === "All"
                ? "bg-[#EAF1FF] text-[#102D78] border-blue-300"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg border transition-colors ${
                categoryFilter === cat
                  ? "bg-[#EAF1FF] text-[#102D78] border-blue-300"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Process Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredProcesses.length === 0 ? (
          <div className="md:col-span-2 p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-500">
            No business processes match your filter.
          </div>
        ) : (
          filteredProcesses.map((proc) => {
            const risk: RiskLevel = proc.riskLevel || "High";
            const freq: ReviewFreq = proc.reviewFrequency || "Monthly";
            const isExpanded = expandedCode === proc.processCode;
            const selectedFacs = proc.applicableFacilityIds || facilities.map((f) => f.id);

            return (
              <div
                key={proc.processCode}
                className={`rounded-2xl border transition-all flex flex-col justify-between ${
                  proc.isActive
                    ? "bg-[#EAF1FF]/40 border-[#2457D6]/75 shadow-xs"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="p-4 space-y-2.5">
                  {/* Top Row: Badges + Active Toggle */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-white px-1.5 py-0.5 rounded border border-blue-200">
                          {proc.processCode}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-slate-500">
                          {proc.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border ${RISK_STYLES[risk]}`}
                        >
                          <ShieldAlert className="w-2.5 h-2.5" />
                          {risk}
                        </span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-white text-slate-600 border border-slate-200">
                          <Clock className="w-2.5 h-2.5 text-slate-400" />
                          {freq}
                        </span>
                      </div>

                      <div className="text-xs font-black text-[#0C1B3A] pt-0.5">
                        {proc.processName}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleProcess(proc.processCode)}
                      aria-label={`Toggle ${proc.processName}`}
                      className="shrink-0 mt-0.5"
                    >
                      {proc.isActive ? (
                        <CheckCircle2 className="w-5 h-5 text-[#2457D6]" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">{proc.description}</p>

                  {/* Triggered Compliance Area Chips */}
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {proc.triggersComplianceAreas.map((area) => (
                      <span
                        key={area}
                        className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-[#102D78]"
                      >
                        {area}
                      </span>
                    ))}
                  </div>

                  {/* Assigned Owner / Dept Mini-Footer */}
                  {(proc.ownerDepartment || proc.ownerName || proc.sopReference) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-semibold text-slate-600">
                      {proc.ownerDepartment && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-slate-200">
                          <Building className="w-3 h-3 text-[#2457D6]" />
                          {proc.ownerDepartment}
                        </span>
                      )}
                      {proc.ownerName && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-slate-200">
                          <UserCheck className="w-3 h-3 text-emerald-600" />
                          {proc.ownerName}
                        </span>
                      )}
                      {proc.sopReference && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-slate-200 font-mono">
                          <FileText className="w-3 h-3 text-slate-500" />
                          {proc.sopReference}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer Bar: Configure / Delete Custom */}
                <div className="px-4 py-2 border-t border-slate-200/70 bg-white/60 rounded-b-2xl flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => setExpandedCode(isExpanded ? null : proc.processCode)}
                    className="inline-flex items-center gap-1 font-bold text-[#2457D6] hover:text-[#0C2D9C]"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>{isExpanded ? "Hide Settings" : "Configure Owner, Risk & Units"}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {proc.isCustom && (
                    <button
                      type="button"
                      onClick={() => removeCustomProcess(proc.processCode)}
                      className="inline-flex items-center gap-1 font-bold text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                {/* Expandable Process Configuration Panel */}
                {isExpanded && (
                  <div className="p-4 border-t border-blue-200/70 bg-white rounded-b-2xl space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Risk Classification</span>
                        <select
                          value={risk}
                          onChange={(e) =>
                            updateProcess(proc.processCode, { riskLevel: e.target.value as RiskLevel })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 font-semibold"
                        >
                          <option value="Critical">Critical</option>
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Review Frequency</span>
                        <select
                          value={freq}
                          onChange={(e) =>
                            updateProcess(proc.processCode, {
                              reviewFrequency: e.target.value as ReviewFreq,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 font-semibold"
                        >
                          <option value="Daily">Daily</option>
                          <option value="Weekly">Weekly</option>
                          <option value="Monthly">Monthly</option>
                          <option value="Quarterly">Quarterly</option>
                          <option value="Annual">Annual</option>
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Responsible Department</span>
                        <select
                          value={proc.ownerDepartment || ""}
                          onChange={(e) =>
                            updateProcess(proc.processCode, { ownerDepartment: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 font-semibold"
                        >
                          <option value="">-- Select Department --</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.departmentName}>
                              {d.departmentName}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Process Owner</span>
                        <select
                          value={proc.ownerName || ""}
                          onChange={(e) =>
                            updateProcess(proc.processCode, { ownerName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 font-semibold"
                        >
                          <option value="">-- Select Employee --</option>
                          {employees
                            .filter((emp) => emp.fullName.trim())
                            .map((emp) => (
                              <option key={emp.id} value={emp.fullName}>
                                {emp.fullName} ({emp.designation})
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">SOP / Control Reference</span>
                      <input
                        type="text"
                        value={proc.sopReference || ""}
                        onChange={(e) =>
                          updateProcess(proc.processCode, { sopReference: e.target.value })
                        }
                        placeholder={isHc ? "e.g., NABH-SOP-IPC-04" : "e.g., ISO-9001-WI-12"}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 font-mono"
                      />
                    </label>

                    {facilities.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Applicable {isHc ? "Hospital Units" : "Facilities / Plants"}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {facilities.map((fac) => {
                            const checked = selectedFacs.includes(fac.id);
                            return (
                              <button
                                key={fac.id}
                                type="button"
                                onClick={() => toggleFacilityForProcess(proc, fac.id)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                                  checked
                                    ? "bg-[#102D78] text-white border-[#102D78]"
                                    : "bg-slate-50 text-slate-500 border-slate-200 hover:border-[#2457D6]"
                                }`}
                              >
                                {fac.facilityCode} · {fac.facilityName || "Unit"}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Live Compliance Discovery Impact Preview */}
      {triggeredAreas.length > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#F8FAFF] to-[#EEF4FF] border border-blue-200/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#102D78]">
              <Sparkles className="w-3.5 h-3.5 text-[#2457D6]" />
              Compliance Discovery Impact ({triggeredAreas.length} Active Statutory Domains)
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              Auto-feeds Module 08
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {triggeredAreas.map((area) => (
              <span
                key={area}
                className="px-2.5 py-1 rounded-lg bg-white border border-blue-200/90 text-[11px] font-bold text-[#0C1B3A] shadow-2xs"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
