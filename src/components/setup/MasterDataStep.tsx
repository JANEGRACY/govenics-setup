// src/components/setup/MasterDataStep.tsx
// Module 2: Master Data Collection — Fully industry-dynamic across Healthcare, Factory & Enterprise:
//   Tab 1: Operating Units (Hospital Campuses / Manufacturing Plants / Offices)
//   Tab 2: Departments, Employees & Designations Roster (roles, positions, categories, heads)
//   Tab 3: Statutory Registrations & Licenses (with industry presets & expiry alerts)

import { useMemo, useState } from "react";
import type {
  FacilityItem,
  DepartmentItem,
  EmployeeItem,
  StatutoryRegItem,
} from "@/hooks/useOrganizationSetup";
import type { FunctionCategoryMeta } from "@/data/functionComplianceCatalogue";
import { getMasterDataPresets } from "@/data/masterDataPresets";
import {
  Building,
  Layers,
  FileBadge,
  Plus,
  Trash2,
  Users,
  Search,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Briefcase,
  Stethoscope,
  Factory,
  Building2,
} from "lucide-react";

interface Props {
  industryMode: "healthcare" | "factory" | "other";
  industrySector?: string;
  activeFunctions: FunctionCategoryMeta[];
  facilities: FacilityItem[];
  departments: DepartmentItem[];
  employees: EmployeeItem[];
  registrations: StatutoryRegItem[];
  onChangeFacilities: (next: FacilityItem[]) => void;
  onChangeDepartments: (next: DepartmentItem[]) => void;
  onChangeEmployees: (next: EmployeeItem[]) => void;
  onChangeRegistrations: (next: StatutoryRegItem[]) => void;
}

function getExpiryBadge(validUntil?: string): { label: string; tone: "ok" | "warn" | "expired" } | null {
  if (!validUntil) return null;
  const dt = new Date(validUntil);
  if (Number.isNaN(dt.getTime())) return null;
  const diffDays = Math.ceil((dt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: `Expired (${Math.abs(diffDays)}d ago)`, tone: "expired" };
  if (diffDays <= 60) return { label: `Renews in ${diffDays}d`, tone: "warn" };
  return { label: `Valid (${diffDays}d)`, tone: "ok" };
}

export function MasterDataStep({
  industryMode,
  industrySector,
  activeFunctions,
  facilities,
  departments,
  employees,
  registrations,
  onChangeFacilities,
  onChangeDepartments,
  onChangeEmployees,
  onChangeRegistrations,
}: Props) {
  const [subTab, setSubTab] = useState<"facilities" | "departments" | "registrations">("facilities");
  const [empSearch, setEmpSearch] = useState("");
  const [empCategoryFilter, setEmpCategoryFilter] = useState<string>("All");

  const isHc = industryMode === "healthcare";
  const isFactory = industryMode === "factory";
  const presets = useMemo(() => getMasterDataPresets(industryMode), [industryMode]);

  const totalHeadcount = useMemo(
    () => facilities.reduce((sum, f) => sum + (Number(f.headcount) || 0), 0),
    [facilities]
  );
  const totalBeds = useMemo(
    () => facilities.reduce((sum, f) => sum + (Number(f.bedCapacity) || 0), 0),
    [facilities]
  );
  const filledRegsCount = useMemo(
    () => registrations.filter((r) => r.registrationNumber.trim().length >= 3).length,
    [registrations]
  );

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (empCategoryFilter !== "All" && emp.category !== empCategoryFilter) return false;
      if (empSearch.trim()) {
        const q = empSearch.toLowerCase();
        const hay = `${emp.fullName} ${emp.designation} ${emp.category} ${emp.departmentName} ${emp.email} ${emp.employeeCode} ${emp.statutoryRoleTag}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [employees, empCategoryFilter, empSearch]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const addFacility = () => {
    onChangeFacilities([
      ...facilities,
      {
        id: `fac-${Date.now()}`,
        facilityName: "",
        facilityCode: isHc
          ? `HOSP-0${facilities.length + 1}`
          : isFactory
            ? `PLT-0${facilities.length + 1}`
            : `UNIT-0${facilities.length + 1}`,
        facilityType: presets.facilityTypes[1] || presets.facilityTypes[0],
        state: facilities[0]?.state || "Tamil Nadu",
        city: "",
        headcount: 50,
        bedCapacity: isHc ? 50 : 0,
        icuOtBeds: isHc ? 8 : 0,
        shiftsPerDay: isFactory ? 2 : 1,
        isHazardous: false,
        isPrimary: false,
      },
    ]);
  };

  const addDepartment = (preset?: { name: string; defaultHeadDesignation: string }) => {
    onChangeDepartments([
      ...departments,
      {
        id: `dept-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        departmentName: preset?.name || "",
        functionKey: activeFunctions[0]?.key || "",
        headName: "",
        headDesignation: preset?.defaultHeadDesignation || presets.designations[0],
        headEmail: "",
        staffCount: 6,
      },
    ]);
  };

  const addEmployee = () => {
    const nextNum = String(employees.length + 1).padStart(3, "0");
    onChangeEmployees([
      {
        id: `emp-${Date.now()}`,
        employeeCode: isHc ? `HC-${nextNum}` : isFactory ? `FAC-${nextNum}` : `EMP-${nextNum}`,
        fullName: "",
        designation: presets.designations[Math.min(employees.length, presets.designations.length - 1)],
        category: presets.employeeCategories[0],
        departmentName: departments[0]?.departmentName || presets.departmentPresets[0].name,
        facilityName: facilities[0]?.facilityName || "",
        email: "",
        phone: "",
        statutoryRoleTag: presets.statutoryRoleTags[3] || presets.statutoryRoleTags[0],
        status: "Active",
      },
      ...employees,
    ]);
  };

  const addRegistration = (preset?: { registrationType: string; issuingAuthority: string }) => {
    onChangeRegistrations([
      ...registrations,
      {
        id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        registrationType: preset?.registrationType || presets.registrationPresets[0].registrationType,
        registrationNumber: "",
        issuingAuthority: preset?.issuingAuthority || presets.registrationPresets[0].issuingAuthority,
        validFrom: "",
        validUntil: "",
        status: "Pending",
      },
    ]);
  };

  const existingDeptNames = useMemo(
    () => new Set(departments.map((d) => d.departmentName.trim().toLowerCase())),
    [departments]
  );
  const existingRegTypes = useMemo(
    () => new Set(registrations.map((r) => r.registrationType.trim().toLowerCase())),
    [registrations]
  );

  const ModeIcon = isHc ? Stethoscope : isFactory ? Factory : Building2;

  return (
    <div className="space-y-5 text-left">
      {/* Header + Industry Sync Badge */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">2. Master Data Collection</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure operating {isHc ? "hospitals & clinical units" : isFactory ? "plants & factory units" : "offices & units"}, departments, employees &amp; designations, and statutory registrations.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EAF1FF] border border-blue-200 text-[#102D78] text-[11px] font-extrabold shrink-0">
          <ModeIcon className="w-3.5 h-3.5 text-[#2457D6]" />
          <span>{industrySector ? `${industrySector}` : presets.badgeLabel}</span>
          <span className="px-1.5 py-0.5 rounded bg-white text-[9px] uppercase tracking-wider text-[#2457D6] border border-blue-200">
            Auto-Synced
          </span>
        </div>
      </div>

      {/* Live Master Data Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            {isHc ? "Clinical Units" : isFactory ? "Plant Units" : "Operating Units"}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{facilities.length}</span>
            <span className="text-[11px] font-semibold text-slate-500">
              {isHc ? `${totalBeds} beds · ${totalHeadcount} staff` : `${totalHeadcount} workforce`}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Departments Mapped
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{departments.length}</span>
            <span className="text-[11px] font-semibold text-slate-500">
              {activeFunctions.length} sector functions
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Employees &amp; Designations
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{employees.length}</span>
            <span className="text-[11px] font-semibold text-slate-500">
              {employees.filter((e) => e.fullName.trim()).length} named profiles
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Statutory Licenses
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">
              {filledRegsCount}/{registrations.length}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              {filledRegsCount > 0 ? "verified IDs" : "pending IDs"}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs">
        {[
          {
            id: "facilities" as const,
            label: `${presets.facilityTabLabel} (${facilities.length})`,
            icon: Building,
          },
          {
            id: "departments" as const,
            label: `Departments & Employees (${departments.length} · ${employees.length})`,
            icon: Layers,
          },
          {
            id: "registrations" as const,
            label: `Statutory Registrations (${registrations.length})`,
            icon: FileBadge,
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-extrabold transition-all ${
                active
                  ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-xs"
                  : "text-slate-600 hover:bg-white hover:text-[#102D78]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* PAGE 1: FACILITIES / HOSPITAL CAMPUSES / PLANTS                       */}
      {/* ===================================================================== */}
      {subTab === "facilities" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs text-slate-500">
              Add each physical {presets.facilitySingular.toLowerCase()} with jurisdiction, category, and capacity thresholds.
            </div>
            <button
              type="button"
              onClick={addFacility}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add {presets.facilitySingular}
            </button>
          </div>

          {facilities.map((fac, idx) => (
            <div
              key={fac.id}
              className="p-5 rounded-2xl bg-slate-50/75 border border-slate-200/90 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#102D78] text-white font-mono text-[10px] font-bold">
                    {fac.facilityCode}
                  </span>
                  <span className="font-extrabold text-[#0C1B3A]">
                    {fac.isPrimary ? `Primary ${presets.facilitySingular}` : `${presets.facilitySingular} #${idx + 1}`}
                  </span>
                  {fac.isPrimary && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      Headquarters / Primary
                    </span>
                  )}
                </div>
                {!fac.isPrimary && (
                  <button
                    type="button"
                    onClick={() => onChangeFacilities(facilities.filter((f) => f.id !== fac.id))}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-bold text-slate-700">{presets.facilitySingular} Name *</span>
                  <input
                    type="text"
                    placeholder={isHc ? "e.g., CMC Main Hospital Campus" : "e.g., Unit-1 Manufacturing Plant"}
                    value={fac.facilityName}
                    onChange={(e) =>
                      onChangeFacilities(
                        facilities.map((f) => (f.id === fac.id ? { ...f, facilityName: e.target.value } : f))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Facility Code</span>
                  <input
                    type="text"
                    value={fac.facilityCode}
                    onChange={(e) =>
                      onChangeFacilities(
                        facilities.map((f) =>
                          f.id === fac.id ? { ...f, facilityCode: e.target.value.toUpperCase() } : f
                        )
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Facility Category *</span>
                  <select
                    value={presets.facilityTypes.includes(fac.facilityType) ? fac.facilityType : presets.facilityTypes[0]}
                    onChange={(e) =>
                      onChangeFacilities(
                        facilities.map((f) => (f.id === fac.id ? { ...f, facilityType: e.target.value } : f))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {presets.facilityTypes.map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">State / Jurisdiction</span>
                  <input
                    type="text"
                    placeholder="e.g., Tamil Nadu"
                    value={fac.state}
                    onChange={(e) =>
                      onChangeFacilities(
                        facilities.map((f) => (f.id === fac.id ? { ...f, state: e.target.value } : f))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">City</span>
                  <input
                    type="text"
                    placeholder="e.g., Chennai / Vellore"
                    value={fac.city}
                    onChange={(e) =>
                      onChangeFacilities(
                        facilities.map((f) => (f.id === fac.id ? { ...f, city: e.target.value } : f))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">
                    {isHc ? "Total Clinical & Admin Staff" : "Total Workforce / Workers"}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={fac.headcount}
                    onChange={(e) =>
                      onChangeFacilities(
                        facilities.map((f) =>
                          f.id === fac.id ? { ...f, headcount: Number(e.target.value) || 0 } : f
                        )
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold tabular-nums"
                  />
                </label>

                {isHc ? (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="font-bold text-slate-700">Total Beds</span>
                      <input
                        type="number"
                        min={0}
                        value={fac.bedCapacity}
                        onChange={(e) =>
                          onChangeFacilities(
                            facilities.map((f) =>
                              f.id === fac.id ? { ...f, bedCapacity: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-slate-700">ICU / OT Beds</span>
                      <input
                        type="number"
                        min={0}
                        value={fac.icuOtBeds ?? 0}
                        onChange={(e) =>
                          onChangeFacilities(
                            facilities.map((f) =>
                              f.id === fac.id ? { ...f, icuOtBeds: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold tabular-nums"
                      />
                    </label>
                  </div>
                ) : isFactory ? (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="font-bold text-slate-700">Shifts / Day</span>
                      <select
                        value={fac.shiftsPerDay ?? 2}
                        onChange={(e) =>
                          onChangeFacilities(
                            facilities.map((f) =>
                              f.id === fac.id ? { ...f, shiftsPerDay: Number(e.target.value) } : f
                            )
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        <option value={1}>1 Shift</option>
                        <option value={2}>2 Shifts</option>
                        <option value={3}>3 Shifts (24x7)</option>
                      </select>
                    </label>
                    <label className="space-y-1 flex flex-col justify-end">
                      <span className="font-bold text-slate-700">Hazardous</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeFacilities(
                            facilities.map((f) =>
                              f.id === fac.id ? { ...f, isHazardous: !f.isHazardous } : f
                            )
                          )
                        }
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-extrabold transition-colors ${
                          fac.isHazardous
                            ? "bg-amber-50 text-amber-800 border-amber-300"
                            : "bg-white text-slate-500 border-slate-200"
                        }`}
                      >
                        {fac.isHazardous ? "Yes (Sec 2cb)" : "Standard"}
                      </button>
                    </label>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <span className="font-bold text-slate-700">Operating Schedule</span>
                    <div className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold">
                      Standard Business Hours
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PAGE 2: DEPARTMENTS + EMPLOYEES, ROLES & DESIGNATIONS DIRECTORY       */}
      {/* ===================================================================== */}
      {subTab === "departments" && (
        <div className="space-y-6">
          {/* PART A: DEPARTMENTS */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2457D6]" />
                <div>
                  <h3 className="text-sm font-black text-[#0C1B3A]">
                    {isHc ? "Clinical & Hospital Departments" : isFactory ? "Plant & Operational Departments" : "Organization Departments"} ({departments.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Map each department to its compliance function, head name, and head designation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => addDepartment()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add Department
              </button>
            </div>

            {/* Industry-Specific Quick-Add Department Presets */}
            <div className="flex flex-wrap items-center gap-1.5 p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#102D78] mr-1">
                <Sparkles className="w-3 h-3 text-[#2457D6]" />
                Quick-Add {isHc ? "Healthcare" : isFactory ? "Factory" : "Enterprise"} Depts:
              </span>
              {presets.departmentPresets
                .filter((p) => !existingDeptNames.has(p.name.toLowerCase()))
                .slice(0, 6)
                .map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => addDepartment(preset)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 hover:border-[#2457D6] hover:bg-[#EAF1FF] text-[11px] font-bold text-[#102D78] transition-colors"
                  >
                    + {preset.name}
                  </button>
                ))}
            </div>

            <div className="space-y-2.5">
              {departments.map((d) => (
                <div
                  key={d.id}
                  className="p-4 rounded-2xl bg-slate-50/75 border border-slate-200/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end text-xs"
                >
                  <label className="lg:col-span-3 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Department Name</span>
                    <input
                      type="text"
                      placeholder="Department Name"
                      value={d.departmentName}
                      onChange={(e) =>
                        onChangeDepartments(
                          departments.map((x) => (x.id === d.id ? { ...x, departmentName: e.target.value } : x))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-[#0C1B3A]"
                    />
                  </label>

                  <label className="lg:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Compliance Category</span>
                    <select
                      value={d.functionKey}
                      onChange={(e) =>
                        onChangeDepartments(
                          departments.map((x) => (x.id === d.id ? { ...x, functionKey: e.target.value } : x))
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      {activeFunctions.map((fn) => (
                        <option key={fn.key} value={fn.key}>
                          {fn.shortName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="lg:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Head Designation</span>
                    <select
                      value={
                        d.headDesignation && presets.designations.includes(d.headDesignation)
                          ? d.headDesignation
                          : presets.designations[0]
                      }
                      onChange={(e) =>
                        onChangeDepartments(
                          departments.map((x) => (x.id === d.id ? { ...x, headDesignation: e.target.value } : x))
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      {presets.designations.map((des) => (
                        <option key={des} value={des}>
                          {des}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="lg:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Department Head</span>
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={d.headName}
                      onChange={(e) =>
                        onChangeDepartments(
                          departments.map((x) => (x.id === d.id ? { ...x, headName: e.target.value } : x))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </label>

                  <label className="lg:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Head Email</span>
                    <input
                      type="email"
                      placeholder="head@org.com"
                      value={d.headEmail}
                      onChange={(e) =>
                        onChangeDepartments(
                          departments.map((x) => (x.id === d.id ? { ...x, headEmail: e.target.value } : x))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </label>

                  <div className="lg:col-span-1 flex justify-end pb-1">
                    <button
                      type="button"
                      onClick={() => onChangeDepartments(departments.filter((x) => x.id !== d.id))}
                      title="Remove Department"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PART B: EMPLOYEES, ROLES & DESIGNATIONS DIRECTORY */}
          <div className="pt-5 border-t border-slate-200 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#2457D6]" />
                <div>
                  <h3 className="text-sm font-black text-[#0C1B3A]">
                    Employees, Designations &amp; Role Directory ({employees.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Register who your {isHc ? "clinical, nursing & hospital" : isFactory ? "plant, EHS & factory" : "organization"} employees are, their exact designation, category, department, and compliance role.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={addEmployee}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 shadow-xs transition-opacity shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add Employee
              </button>
            </div>

            {/* Search & Industry Category Filter Pills */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Search employee name, designation, or dept..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setEmpCategoryFilter("All")}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    empCategoryFilter === "All"
                      ? "bg-[#102D78] text-white border-[#102D78]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-[#2457D6]"
                  }`}
                >
                  All ({employees.length})
                </button>
                {presets.employeeCategories.map((cat) => {
                  const count = employees.filter((e) => e.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEmpCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg border transition-colors ${
                        empCategoryFilter === cat
                          ? "bg-[#EAF1FF] text-[#102D78] border-blue-300"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {cat} {count > 0 ? `(${count})` : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Employee Roster Cards */}
            <div className="space-y-3">
              {filteredEmployees.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500 font-semibold">
                  No employees match this filter. Click <span className="font-bold text-[#102D78]">+ Add Employee</span> to register staff and designations.
                </div>
              ) : (
                filteredEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                          {emp.employeeCode}
                        </span>
                        <span className="font-extrabold text-[#0C1B3A]">
                          {emp.fullName.trim() || "Unnamed Employee"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAF1FF] text-[#102D78] border border-blue-200 text-[10px] font-bold">
                          <Briefcase className="w-3 h-3 text-[#2457D6]" />
                          {emp.designation}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200 text-[10px] font-semibold">
                          {emp.category}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={emp.status}
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) =>
                                x.id === emp.id ? { ...x, status: e.target.value as EmployeeItem["status"] } : x
                              )
                            )
                          }
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            emp.status === "Active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : emp.status === "Onboarding"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          <option value="Active">Active</option>
                          <option value="Onboarding">Onboarding</option>
                          <option value="Inactive">Inactive</option>
                        </select>

                        {employees.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onChangeEmployees(employees.filter((x) => x.id !== emp.id))}
                            title="Remove Employee"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Full Name *</span>
                        <input
                          type="text"
                          placeholder={isHc ? "e.g., Dr. Priya Nair" : "e.g., Rajesh Kumar"}
                          value={emp.fullName}
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, fullName: e.target.value } : x))
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white font-bold"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Designation / Position *</span>
                        <select
                          value={
                            presets.designations.includes(emp.designation)
                              ? emp.designation
                              : presets.designations[0]
                          }
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, designation: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white font-semibold"
                        >
                          {presets.designations.map((des) => (
                            <option key={des} value={des}>
                              {des}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Role Category</span>
                        <select
                          value={
                            presets.employeeCategories.includes(emp.category)
                              ? emp.category
                              : presets.employeeCategories[0]
                          }
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, category: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white font-semibold"
                        >
                          {presets.employeeCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Department</span>
                        <select
                          value={emp.departmentName}
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, departmentName: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white font-semibold"
                        >
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.departmentName}>
                              {dept.departmentName || "Unnamed Dept"}
                            </option>
                          ))}
                          {!departments.some((d) => d.departmentName === emp.departmentName) && emp.departmentName && (
                            <option value={emp.departmentName}>{emp.departmentName}</option>
                          )}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Statutory / Compliance Role</span>
                        <select
                          value={
                            presets.statutoryRoleTags.includes(emp.statutoryRoleTag)
                              ? emp.statutoryRoleTag
                              : presets.statutoryRoleTags[0]
                          }
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, statutoryRoleTag: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white font-semibold"
                        >
                          {presets.statutoryRoleTags.map((tag) => (
                            <option key={tag} value={tag}>
                              {tag}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Assigned {presets.facilitySingular}</span>
                        <select
                          value={emp.facilityName}
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, facilityName: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white font-semibold"
                        >
                          {facilities.map((fac) => (
                            <option key={fac.id} value={fac.facilityName}>
                              {fac.facilityName || fac.facilityCode}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Official Email</span>
                        <input
                          type="email"
                          placeholder="name@organization.com"
                          value={emp.email}
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, email: e.target.value } : x))
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Phone / Mobile</span>
                        <input
                          type="text"
                          placeholder="+91 98XXX XXXXX"
                          value={emp.phone}
                          onChange={(e) =>
                            onChangeEmployees(
                              employees.map((x) => (x.id === emp.id ? { ...x, phone: e.target.value } : x))
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                        />
                      </label>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PAGE 3: STATUTORY REGISTRATIONS & LICENSES                            */}
      {/* ===================================================================== */}
      {subTab === "registrations" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs text-slate-500">
              Track active {isHc ? "clinical, BMW, AERB, drug & fire" : isFactory ? "factory, SPCB, PESO, boiler & labour" : "statutory"} licenses, issuing authorities, and renewal deadlines.
            </div>
            <button
              type="button"
              onClick={() => addRegistration()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add Registration / License
            </button>
          </div>

          {/* Industry-Specific Quick-Add License Presets */}
          <div className="flex flex-wrap items-center gap-1.5 p-3 rounded-xl bg-blue-50/50 border border-blue-100">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#102D78] mr-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2457D6]" />
              Quick-Add {isHc ? "Healthcare" : isFactory ? "Factory" : "Statutory"} Licenses:
            </span>
            {presets.registrationPresets
              .filter((p) => !existingRegTypes.has(p.registrationType.toLowerCase()))
              .slice(0, 6)
              .map((preset) => (
                <button
                  key={preset.registrationType}
                  type="button"
                  onClick={() => addRegistration(preset)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 hover:border-[#2457D6] hover:bg-[#EAF1FF] text-[11px] font-bold text-[#102D78] transition-colors"
                >
                  + {preset.registrationType}
                </button>
              ))}
          </div>

          <div className="space-y-3">
            {registrations.map((r) => {
              const expiry = getExpiryBadge(r.validUntil);
              return (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl bg-slate-50/75 border border-slate-200/90 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#0C1B3A]">
                        {r.registrationType || "New Statutory Registration"}
                      </span>
                      {expiry && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            expiry.tone === "expired"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : expiry.tone === "warn"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {expiry.tone === "expired" ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : expiry.tone === "warn" ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {expiry.label}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={r.status}
                        onChange={(e) =>
                          onChangeRegistrations(
                            registrations.map((x) =>
                              x.id === r.id ? { ...x, status: e.target.value as StatutoryRegItem["status"] } : x
                            )
                          )
                        }
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          r.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : r.status === "Renewal Due"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        <option value="Active">Active</option>
                        <option value="Renewal Due">Renewal Due</option>
                        <option value="Pending">Pending</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => onChangeRegistrations(registrations.filter((x) => x.id !== r.id))}
                        title="Remove Registration"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                    <label className="lg:col-span-4 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">License / Registration Type</span>
                      <input
                        type="text"
                        placeholder="License / Registration Type"
                        value={r.registrationType}
                        onChange={(e) =>
                          onChangeRegistrations(
                            registrations.map((x) =>
                              x.id === r.id ? { ...x, registrationType: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                      />
                    </label>

                    <label className="lg:col-span-3 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Registration / License No. *</span>
                      <input
                        type="text"
                        placeholder="e.g., TN/CEA/2026/00142"
                        value={r.registrationNumber}
                        onChange={(e) =>
                          onChangeRegistrations(
                            registrations.map((x) =>
                              x.id === r.id
                                ? {
                                    ...x,
                                    registrationNumber: e.target.value.toUpperCase(),
                                    status: e.target.value.trim().length >= 3 && x.status === "Pending" ? "Active" : x.status,
                                  }
                                : x
                            )
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                      />
                    </label>

                    <label className="lg:col-span-3 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Issuing Authority</span>
                      <input
                        type="text"
                        placeholder="Issuing Authority"
                        value={r.issuingAuthority}
                        onChange={(e) =>
                          onChangeRegistrations(
                            registrations.map((x) =>
                              x.id === r.id ? { ...x, issuingAuthority: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </label>

                    <label className="lg:col-span-2 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Valid Until</span>
                      <input
                        type="date"
                        value={r.validUntil}
                        onChange={(e) =>
                          onChangeRegistrations(
                            registrations.map((x) => (x.id === r.id ? { ...x, validUntil: e.target.value } : x))
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
