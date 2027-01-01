// src/pages/OrganizationSetupCentrePage.tsx
// GOVENICS Organization Setup Centre — Guided 8-module enterprise onboarding & compliance configuration hub
// with live Enterprise Data & Communication Sources stat cards (DB, CMS, Videos, Docs, Emails, Whatsapps) & drill-downs.

import { useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { SetupLayout } from "@/components/layout/SetupLayout";
import {
  useOrganizationSetup,
  type SetupStepKey,
} from "@/hooks/useOrganizationSetup";
import { OrgConfigurationStep } from "@/components/setup/OrgConfigurationStep";
import { MasterDataStep } from "@/components/setup/MasterDataStep";
import { BusinessProcessStep } from "@/components/setup/BusinessProcessStep";
import { RolesResponsibilitiesStep } from "@/components/setup/RolesResponsibilitiesStep";
import { KeyPersonsStep } from "@/components/setup/KeyPersonsStep";
import { NotificationsAlertsStep } from "@/components/setup/NotificationsAlertsStep";
import { SetupReadinessStep } from "@/components/setup/SetupReadinessStep";
import { ComplianceDiscoveryStep } from "@/components/setup/ComplianceDiscoveryStep";
import { DataSourcesStatCards } from "@/components/setup/DataSourcesStatCards";
import type { SetupDataSourcesMap } from "@/data/setupDataSources";
import { getIndustryModeBadgeLabel } from "@/data/healthcareComplianceCatalogue";
import {
  Building2,
  Database,
  Sliders,
  Users,
  UserCheck,
  BellRing,
  ShieldCheck,
  Sparkles,
  Save,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Settings2,
  AlertCircle,
  Layers,
} from "lucide-react";

const SETUP_STEPS: Array<{ key: SetupStepKey; num: string; label: string; icon: any }> = [
  { key: "organization", num: "01", label: "Organization Configuration", icon: Building2 },
  { key: "master-data", num: "02", label: "Master Data Collection", icon: Database },
  { key: "processes", num: "03", label: "Business Process Setup", icon: Sliders },
  { key: "roles", num: "04", label: "Roles & Responsibilities", icon: Users },
  { key: "key-persons", num: "05", label: "Key Persons & Ownership", icon: UserCheck },
  { key: "notifications", num: "06", label: "Notifications & Alerts", icon: BellRing },
  { key: "readiness", num: "07", label: "Setup Readiness Review", icon: ShieldCheck },
  { key: "discovery", num: "08", label: "Compliance Discovery", icon: Sparkles },
];

export default function OrganizationSetupCentrePage() {
  const { stepKey } = useParams<{ stepKey?: string }>();
  const navigate = useNavigate();

  const {
    state,
    setState,
    liveDataSources,
    setLiveDataSources,
    dataSourcesLoading,
    dataSourcesSyncedAt,
    refreshLiveDataSources,
    industryMode,
    changeIndustryMode,
    activeFunctions,
    readinessChecks,
    readinessScore,
    discoveredPreview,
    loading,
    saving,
    lastSavedMsg,
    saveSetupState,
    activateDiscovery,
    user,
  } = useOrganizationSetup();

  const activeStepKey: SetupStepKey =
    SETUP_STEPS.find((s) => s.key === stepKey)?.key || "organization";
  const activeIndex = SETUP_STEPS.findIndex((s) => s.key === activeStepKey);
  const activeStepMeta = SETUP_STEPS[activeIndex] || SETUP_STEPS[0];

  useEffect(() => {
    document.title = "Organization Setup Centre | GOVENICS GRC";
  }, []);

  const completedStepsCount = useMemo(() => {
    let count = readinessChecks.filter((c) => c.passed).length;
    if (state.signedOffAt) count += 1;
    if (state.discoveryActivatedAt) count += 1;
    return count;
  }, [readinessChecks, state.signedOffAt, state.discoveryActivatedAt]);

  const activeStepCheck = useMemo(
    () => readinessChecks.find((c) => c.stepKey === activeStepKey) || null,
    [readinessChecks, activeStepKey]
  );

  const goToStep = (key: SetupStepKey) => {
    navigate(`/${key}`);
  };

  const handleSaveAndContinue = async () => {
    await saveSetupState(state, "Configuration saved successfully.");
    if (activeIndex < SETUP_STEPS.length - 1) {
      goToStep(SETUP_STEPS[activeIndex + 1].key);
    }
  };

  const handleSignOff = async () => {
    const next = {
      ...state,
      signedOffAt: new Date().toISOString(),
      signedOffBy: user?.fullName || user?.email || "Compliance Administrator",
    };
    await saveSetupState(next, "Setup Readiness signed off.");
  };

  const handleUpdateDataSources = (nextDataSources: SetupDataSourcesMap, toastMsg?: string) => {
    setLiveDataSources(nextDataSources);
    const nextState = { ...state, dataSources: nextDataSources };
    saveSetupState(nextState, toastMsg || "Data source configuration updated.");
  };

  const readinessPercent = Math.min(100, Math.max(0, readinessScore));

  return (
    <SetupLayout>
      <div className="space-y-6 text-left">
        {/* Executive Navy-to-Royal-Blue Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#091530] via-[#102D78] to-[#2457D6] text-white p-6 sm:p-7 shadow-lg border border-blue-900/40">
          {/* Subtle Decorative Glow & Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/3 -bottom-24 w-64 h-64 rounded-full bg-indigo-400/15 blur-3xl"
          />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold tracking-wider uppercase backdrop-blur-xs">
                  <Settings2 className="w-3.5 h-3.5 text-sky-200" />
                  <span>Organization Setup Centre</span>
                  <span className="opacity-60">·</span>
                  <select
                    aria-label="Active Industry Mode"
                    value={industryMode}
                    onChange={(e) =>
                      changeIndustryMode(
                        e.target.value as "healthcare" | "factory" | "other"
                      )
                    }
                    className="bg-transparent text-white font-extrabold uppercase tracking-wider text-[10px] focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="healthcare" className="text-[#0C1B3A] bg-white">
                      {industryMode === "healthcare"
                        ? getIndustryModeBadgeLabel("healthcare", state.orgConfig.industrySector || user?.industry)
                        : "Healthcare & Clinical Mode"}
                    </option>
                    <option value="factory" className="text-[#0C1B3A] bg-white">
                      {industryMode === "factory"
                        ? getIndustryModeBadgeLabel("factory", state.orgConfig.industrySector || user?.industry)
                        : "Manufacturing & Factory Mode"}
                    </option>
                    <option value="other" className="text-[#0C1B3A] bg-white">
                      {industryMode === "other"
                        ? getIndustryModeBadgeLabel("other", state.orgConfig.industrySector || user?.industry)
                        : "Enterprise Governance Mode"}
                    </option>
                  </select>
                </div>

                {state.orgConfig.legalName?.trim() && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-[10px] font-bold text-emerald-100">
                    <Building2 className="w-3 h-3" />
                    <span>{state.orgConfig.legalName}</span>
                  </div>
                )}

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-blue-100 tabular-nums">
                  <Layers className="w-3 h-3 text-sky-200" />
                  <span>{completedStepsCount} / 8 Modules Ready</span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Organization Setup Centre
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Sleek Setup Readiness Progress Card */}
              <button
                type="button"
                onClick={() => goToStep("readiness")}
                title="View Setup Readiness Review"
                className="group min-w-[205px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/25 hover:border-sky-300/60 backdrop-blur-md transition-all text-left shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-100">
                      Setup Readiness
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-400/20 border border-sky-300/30 text-[9px] font-extrabold text-sky-100">
                      {readinessPercent >= 90
                        ? "Audit Ready"
                        : readinessPercent >= 60
                          ? "In Progress"
                          : "Getting Started"}
                    </span>
                  </div>
                  <span className="text-lg font-black tabular-nums text-white leading-none">
                    {readinessPercent}%
                  </span>
                </div>
                <div className="mt-2 w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-300 via-cyan-200 to-white transition-all duration-500"
                    style={{ width: `${readinessPercent}%` }}
                  />
                </div>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => saveSetupState(state, "All setup changes saved.")}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0C1B3A] hover:bg-sky-50 text-xs font-extrabold shadow-md ring-1 ring-white/40 transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-[#2457D6]" />
                <span>{saving ? "Saving..." : "Save Progress"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Toast Feedback Banner */}
        {lastSavedMsg && (
          <div className="px-4 py-2.5 rounded-xl bg-[#EAF1FF] border border-blue-200 text-[#102D78] text-xs font-bold flex items-center gap-2 shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-[#2457D6] shrink-0" />
            <span>{lastSavedMsg}</span>
          </div>
        )}

        {/* Enterprise Data & Communication Sources Stat Cards + Drill-Down (DB, CMS, Videos, Docs, Emails, Whatsapps) */}
        <DataSourcesStatCards
          dataSources={liveDataSources}
          loading={dataSourcesLoading}
          syncedAt={dataSourcesSyncedAt}
          onRefreshLive={() => refreshLiveDataSources(true)}
          onUpdateDataSources={handleUpdateDataSources}
          onJumpToStep={goToStep}
        />

        {/* Main 2-Column Guided Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left 8-Step Progress Rail (Sticky on Desktop) */}
          <aside className="xl:col-span-3 xl:sticky xl:top-20 bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-xs space-y-2.5">
            <div className="px-2 pt-1 pb-2 border-b border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Setup Modules (8 Steps)
                </span>
                <span className="text-[11px] font-extrabold text-[#102D78] tabular-nums">
                  {completedStepsCount}/8
                </span>
              </div>
              {/* Compact Step Progress Bar */}
              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] transition-all duration-500"
                  style={{ width: `${Math.round((completedStepsCount / 8) * 100)}%` }}
                />
              </div>
            </div>

            <nav className="space-y-1" aria-label="Setup Steps">
              {SETUP_STEPS.map((s) => {
                const Icon = s.icon;
                const isActive = s.key === activeStepKey;
                const check = readinessChecks.find((c) => c.stepKey === s.key);
                const isDone =
                  s.key === "readiness"
                    ? Boolean(state.signedOffAt)
                    : s.key === "discovery"
                      ? Boolean(state.discoveryActivatedAt)
                      : Boolean(check?.passed);
                const missingCount = check?.missingItems?.length || 0;

                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => goToStep(s.key)}
                    className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-sm"
                        : "text-slate-700 hover:bg-blue-50/70 hover:text-[#102D78]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-sky-200" : "text-[#2457D6]"
                        }`}
                      />
                      <span className="truncate">
                        <span className="opacity-70 mr-1.5 font-mono text-[10px]">
                          {s.num}
                        </span>
                        {s.label}
                      </span>
                    </span>

                    {isDone ? (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-emerald-300" : "text-emerald-500"
                        }`}
                      />
                    ) : missingCount > 0 ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold shrink-0 tabular-nums ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {missingCount} left
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Active Step Panel */}
          <div className="xl:col-span-9 bg-white border border-slate-200/90 rounded-2xl shadow-xs flex flex-col justify-between overflow-hidden">
            {/* Subtle Step Context Header Bar */}
            <div className="px-6 py-3.5 bg-slate-50/75 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-[#EAF1FF] text-[#102D78] border border-blue-200 font-extrabold text-[10px] uppercase tracking-wider tabular-nums">
                  Step {activeStepMeta.num} of 08
                </span>
                <span className="font-bold text-slate-600">
                  {activeStepMeta.label}
                </span>
              </div>

              {activeStepCheck && (
                activeStepCheck.passed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Module Complete ({activeStepCheck.score}/{activeStepCheck.maxScore} pts)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    Missing: {activeStepCheck.missingItems[0]}
                  </span>
                )
              )}
            </div>

            <div className="p-6 flex flex-col justify-between gap-6">
              {loading ? (
                <div className="py-16 text-center text-xs font-bold text-slate-500">
                  Loading Organization Setup Centre...
                </div>
              ) : (
                <div>
                  {activeStepKey === "organization" && (
                    <OrgConfigurationStep
                      data={state.orgConfig}
                      onChange={(orgConfig) => setState((prev) => ({ ...prev, orgConfig }))}
                    />
                  )}
                  {activeStepKey === "master-data" && (
                    <MasterDataStep
                      industryMode={industryMode}
                      industrySector={state.orgConfig.industrySector || user?.industry}
                      activeFunctions={activeFunctions}
                      facilities={state.facilities}
                      departments={state.departments}
                      employees={state.employees}
                      registrations={state.registrations}
                      onChangeFacilities={(facilities) => setState((prev) => ({ ...prev, facilities }))}
                      onChangeDepartments={(departments) => setState((prev) => ({ ...prev, departments }))}
                      onChangeEmployees={(employees) => setState((prev) => ({ ...prev, employees }))}
                      onChangeRegistrations={(registrations) => setState((prev) => ({ ...prev, registrations }))}
                    />
                  )}
                  {activeStepKey === "processes" && (
                    <BusinessProcessStep
                      industryMode={industryMode}
                      processes={state.processes}
                      facilities={state.facilities}
                      departments={state.departments}
                      employees={state.employees}
                      onChange={(processes) => setState((prev) => ({ ...prev, processes }))}
                    />
                  )}
                  {activeStepKey === "roles" && (
                    <RolesResponsibilitiesStep
                      rolesRaci={state.rolesRaci}
                      keyPersons={state.keyPersons}
                      departments={state.departments}
                      onChange={(rolesRaci) => setState((prev) => ({ ...prev, rolesRaci }))}
                    />
                  )}
                  {activeStepKey === "key-persons" && (
                    <KeyPersonsStep
                      industryMode={industryMode}
                      keyPersons={state.keyPersons}
                      onChange={(keyPersons) => setState((prev) => ({ ...prev, keyPersons }))}
                    />
                  )}
                  {activeStepKey === "notifications" && (
                    <NotificationsAlertsStep
                      industryMode={industryMode}
                      orgName={state.orgConfig.legalName || user?.companyName || "Your Organization"}
                      employees={state.employees}
                      keyPersons={state.keyPersons}
                      data={state.notifications}
                      onChange={(notifications) => setState((prev) => ({ ...prev, notifications }))}
                    />
                  )}
                  {activeStepKey === "readiness" && (
                    <SetupReadinessStep
                      checks={readinessChecks}
                      readinessScore={readinessScore}
                      signedOffAt={state.signedOffAt}
                      signedOffBy={state.signedOffBy}
                      onJumpToStep={goToStep}
                      onSignOff={handleSignOff}
                      saving={saving}
                    />
                  )}
                  {activeStepKey === "discovery" && (
                    <ComplianceDiscoveryStep
                      discovered={discoveredPreview}
                      rolesRaci={state.rolesRaci}
                      employees={state.employees}
                      keyPersons={state.keyPersons}
                      notifications={state.notifications}
                      activatedAt={state.discoveryActivatedAt}
                      saving={saving}
                      onActivate={activateDiscovery}
                    />
                  )}
                </div>
              )}

              {/* Step Footer Navigation */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={activeIndex <= 0}
                  onClick={() => activeIndex > 0 && goToStep(SETUP_STEPS[activeIndex - 1].key)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#2457D6] hover:text-[#102D78] transition-colors disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous Step</span>
                </button>

                <div className="hidden sm:flex items-center gap-1.5">
                  {SETUP_STEPS.map((s, idx) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => goToStep(s.key)}
                      title={`${s.num} ${s.label}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeIndex
                          ? "w-6 bg-[#2457D6]"
                          : "w-2 bg-slate-200 hover:bg-slate-300"
                      }`}
                    />
                  ))}
                </div>

                {activeIndex < SETUP_STEPS.length - 1 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveAndContinue}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 shadow-xs transition-opacity disabled:opacity-50"
                  >
                    <span>{saving ? "Saving..." : "Save & Continue"}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </SetupLayout>
  );
}
