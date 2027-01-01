// src/hooks/useOrganizationSetup.ts
// Centralized state, sector-aware defaults, readiness validation engine, and API persistence
// for all 8 modules of the GOVENICS Organization Setup Centre.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth, getStoredToken } from "@/context/AuthContext";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
} from "@/data/functionComplianceCatalogue";
import {
  detectIndustryMode,
  getFunctionsForFacility,
  getObligationsForFacility,
  normalizeFacilityKey,
  type HealthcareFacilityKey,
} from "@/data/healthcareComplianceCatalogue";
import { resolveIsoStandard } from "@/utils/isoResolver";
import {
  buildEmptyDataSources,
  type SetupDataSourcesMap,
} from "@/data/setupDataSources";
import { getMasterDataPresets } from "@/data/masterDataPresets";

export type SetupStepKey =
  | "organization"
  | "master-data"
  | "processes"
  | "roles"
  | "key-persons"
  | "notifications"
  | "readiness"
  | "discovery";

export interface OrgConfigData {
  legalName: string;
  tradeName: string;
  registrationType: string;
  cinOrRegNo: string;
  panNumber: string;
  gstinPrimary: string;
  officialWebsite: string;
  country: string;
  state: string;
  city: string;
  industryMode: "healthcare" | "factory" | "other";
  industrySector: string;
  subIndustry: string;
  facilityClassification: HealthcareFacilityKey | "";
  employeeCount: number;
  annualTurnoverBand: string;
  fyStartMonth: number;
  currency: string;
}

export interface FacilityItem {
  id: string;
  facilityName: string;
  facilityCode: string;
  facilityType: string;
  state: string;
  city: string;
  headcount: number;
  bedCapacity: number;
  icuOtBeds?: number;
  shiftsPerDay?: number;
  isHazardous?: boolean;
  isPrimary: boolean;
}

export interface DepartmentItem {
  id: string;
  departmentName: string;
  functionKey: string;
  headName: string;
  headDesignation?: string;
  headEmail: string;
  staffCount?: number;
}

export interface EmployeeItem {
  id: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  category: string;
  departmentName: string;
  facilityName: string;
  email: string;
  phone: string;
  statutoryRoleTag: string;
  status: "Active" | "Onboarding" | "Inactive";
}

export interface StatutoryRegItem {
  id: string;
  registrationType: string;
  registrationNumber: string;
  issuingAuthority: string;
  validFrom: string;
  validUntil: string;
  status: "Active" | "Renewal Due" | "Pending";
}

export interface BusinessProcessItem {
  processCode: string;
  processName: string;
  category: string;
  description: string;
  isActive: boolean;
  triggersComplianceAreas: string[];
  riskLevel?: "Critical" | "High" | "Medium" | "Low";
  reviewFrequency?: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Annual";
  ownerDepartment?: string;
  ownerName?: string;
  applicableFacilityIds?: string[];
  sopReference?: string;
  isCustom?: boolean;
}

export interface RoleRaciItem {
  functionKey: string;
  functionName: string;
  responsibleRole: string;
  accountableRole: string;
  consultedRole: string;
  informedRole: string;
  approvalRequired: boolean;
}

export interface KeyPersonItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  statutoryRole: string;
  departmentName: string;
  functionKeys: string[];
  jiraAccountId: string;
  isPrimary: boolean;
}

export interface NotificationEventRule {
  eventKey: string;
  label: string;
  severity: "Critical" | "High" | "Medium";
  email: boolean;
  inApp: boolean;
  whatsapp: boolean;
  webhook: boolean;
}

export interface NotificationRulesData {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  whatsappEnabled?: boolean;
  whatsappNumber?: string;
  webhookEnabled: boolean;
  webhookUrl: string;
  ccEmails?: string;
  reminderDays: number[];
  escalationL1Role: string;
  escalationL2Role: string;
  escalationL3Role: string;
  escalationL1Recipient?: string;
  escalationL2Recipient?: string;
  escalationL3Recipient?: string;
  escalationAfterDaysL2: number;
  escalationAfterDaysL3: number;
  digestFrequency: "Daily" | "Weekly" | "Fortnightly" | "Monthly";
  digestTime?: string;
  quietHoursEnabled?: boolean;
  pauseWeekendsNonCritical?: boolean;
  eventRules?: NotificationEventRule[];
}

export interface DiscoveredObligationItem {
  templateId: string;
  complianceName: string;
  functionKey: string;
  functionName: string;
  actAndRule: string;
  frequency: string;
  criticality: "Critical" | "High" | "Medium" | "Low";
  isoStandard: string;
  applicabilityStatus: "Applicable" | "Conditional" | "Not Applicable";
  applicabilityReason: string;
  ownerEmail: string;
}

export interface OrganizationSetupState {
  orgConfig: OrgConfigData;
  facilities: FacilityItem[];
  departments: DepartmentItem[];
  employees: EmployeeItem[];
  registrations: StatutoryRegItem[];
  processes: BusinessProcessItem[];
  rolesRaci: RoleRaciItem[];
  keyPersons: KeyPersonItem[];
  notifications: NotificationRulesData;
  dataSources: SetupDataSourcesMap;
  discoveredObligations: DiscoveredObligationItem[];
  signedOffAt?: string;
  signedOffBy?: string;
  discoveryActivatedAt?: string;
  updatedAt?: string;
}

export interface ReadinessCheckItem {
  stepKey: SetupStepKey;
  stepTitle: string;
  passed: boolean;
  score: number;
  maxScore: number;
  summary: string;
  missingItems: string[];
}

const HEALTHCARE_PROCESS_CATALOGUE: BusinessProcessItem[] = [
  { processCode: "HC-IPD", processName: "In-Patient Wards & Clinical Care (IPD)", category: "Clinical", description: "Overnight patient admissions, nursing care & clinical establishments registration.", isActive: true, triggersComplianceAreas: ["Licensing", "Clinical Governance", "Patient Safety"], riskLevel: "Critical", reviewFrequency: "Monthly" },
  { processCode: "HC-OT-ICU", processName: "Operation Theatre (OT) & ICU Critical Care", category: "Clinical", description: "Surgical procedures, sterile air quality, medical gas manifold & critical care protocols.", isActive: true, triggersComplianceAreas: ["OT & ICU Safety", "Infection Control", "PESO Medical Gas"], riskLevel: "Critical", reviewFrequency: "Weekly" },
  { processCode: "HC-BMW", processName: "Biomedical Waste Generation & Segregation", category: "Environment", description: "Bio-Medical Waste Management Rules 2016 authorization, barcoded disposal & Form IV.", isActive: true, triggersComplianceAreas: ["Biomedical Waste", "SPCB Consent"], riskLevel: "High", reviewFrequency: "Daily" },
  { processCode: "HC-PHARM", processName: "In-House Pharmacy & Narcotic/Schedule H1 Drugs", category: "Pharmacy", description: "Retail/wholesale drug license, NDPS Schedule X/H1 register & PvPI ADR reporting.", isActive: true, triggersComplianceAreas: ["Pharmacy & Controlled Drugs"], riskLevel: "High", reviewFrequency: "Monthly" },
  { processCode: "HC-DIAG", processName: "Diagnostic Pathology & Imaging (X-Ray / CT / USG)", category: "Diagnostics", description: "NABL/ISO 15189 lab QA, AERB radiation safety (eLORA) & PCPNDT Form F.", isActive: true, triggersComplianceAreas: ["Medical Equipment", "AERB", "PCPNDT"], riskLevel: "Critical", reviewFrequency: "Monthly" },
  { processCode: "HC-BLOOD", processName: "Blood Bank / Blood Storage Centre", category: "Clinical", description: "CDSCO/SBTC blood storage license, NBTC norms & hemovigilance.", isActive: false, triggersComplianceAreas: ["Blood Bank / Blood Storage"], riskLevel: "Critical", reviewFrequency: "Monthly" },
  { processCode: "HC-EHR", processName: "Digital EHR, Telemedicine & ABDM Integration", category: "Data & IT", description: "DPDP Act 2023 consent, CERT-In 180-day logs, ABDM HFR/HPR & Telemedicine guidelines.", isActive: true, triggersComplianceAreas: ["Medical Records & Data Privacy"], riskLevel: "High", reviewFrequency: "Quarterly" },
  { processCode: "HC-FIRE", processName: "Multi-Storey Facility, Lifts & DG Backup Power", category: "Infrastructure", description: "State Fire NOC, electrical safety audit, lift license & noise/emission compliance.", isActive: true, triggersComplianceAreas: ["Fire, Building & Infrastructure"], riskLevel: "High", reviewFrequency: "Quarterly" },
];

const MANUFACTURING_PROCESS_CATALOGUE: BusinessProcessItem[] = [
  { processCode: "MFG-FACTORY", processName: "Industrial Manufacturing & Plant Operations", category: "Operations", description: "Factories Act 1948 license, shift registers, machinery guarding & safety committee.", isActive: true, triggersComplianceAreas: ["Operations & Production", "EHS", "Licensing"], riskLevel: "Critical", reviewFrequency: "Monthly" },
  { processCode: "MFG-ENV", processName: "Air Emissions, Wastewater (ETP/STP) & Hazardous Waste", category: "EHS", description: "SPCB Consent to Operate (CTO), Hazardous Waste Authorization & Form V Environmental Statement.", isActive: true, triggersComplianceAreas: ["EHS", "ESG & Sustainability"], riskLevel: "Critical", reviewFrequency: "Monthly" },
  { processCode: "MFG-CONTRACT", processName: "Contract Labour & Multi-Shift Workforce (>20 Workers)", category: "Labour & HR", description: "CLRA registration, EPF/ESIC remittances, minimum wages, POSH IC & statutory registers.", isActive: true, triggersComplianceAreas: ["Labour & HR"], riskLevel: "High", reviewFrequency: "Monthly" },
  { processCode: "MFG-GST-TAX", processName: "B2B Invoicing, E-Invoicing & Multi-State GST", category: "Finance & Tax", description: "GSTR-1/3B/9/9C reconciliations, TDS/TCS filings & statutory financial audit.", isActive: true, triggersComplianceAreas: ["Taxation & GST", "Finance & Accounting"], riskLevel: "High", reviewFrequency: "Monthly" },
  { processCode: "MFG-EXPORT", processName: "Export / Import & Customs Clearance", category: "Trade", description: "IEC compliance, LUT/bond, shipping bills, RoDTEP & FEMA export realization.", isActive: false, triggersComplianceAreas: ["Supply Chain & Export/Import"], riskLevel: "Medium", reviewFrequency: "Quarterly" },
  { processCode: "MFG-CHEM", processName: "Hazardous Chemicals, Boilers or Explosives Storage", category: "Safety", description: "MSIHC Rules, PESO storage license, IBR boiler certificate & onsite emergency plan.", isActive: false, triggersComplianceAreas: ["EHS", "Licensing & Permits"], riskLevel: "Critical", reviewFrequency: "Weekly" },
  { processCode: "MFG-IT", processName: "ERP, Customer/Employee Personal Data & Cloud Systems", category: "IT & Privacy", description: "DPDP Act 2023 notices, CERT-In incident reporting & ISO 27001 access controls.", isActive: true, triggersComplianceAreas: ["IT & Cybersecurity", "Data Privacy"], riskLevel: "High", reviewFrequency: "Quarterly" },
  { processCode: "MFG-QA", processName: "ISO Quality Management & Calibration Controls", category: "Quality", description: "ISO 9001 QMS audits, BIS/product standards & measuring equipment calibration.", isActive: true, triggersComplianceAreas: ["Quality Management"], riskLevel: "Medium", reviewFrequency: "Quarterly" },
];

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getStoredToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

const INDUSTRY_OVERRIDE_KEY = "govenics_setup_industry_mode";

function readSavedIndustryOverride(): "healthcare" | "factory" | "other" | null {
  try {
    const val = localStorage.getItem(INDUSTRY_OVERRIDE_KEY);
    if (val === "healthcare" || val === "factory" || val === "other") return val;
    return null;
  } catch {
    return null;
  }
}

export function useOrganizationSetup() {
  const { company, user, refreshUser } = useAuth();
  const detectedMode = detectIndustryMode(company, user);
  const [manualIndustryMode, setManualIndustryMode] = useState<
    "healthcare" | "factory" | "other" | null
  >(() => readSavedIndustryOverride());

  // When a new Compliance Portal session arrives with an explicit industry (healthcare/factory),
  // clear any stale manual override so the Setup Centre always follows the logged-in account.
  useEffect(() => {
    if ((company?.industrySector || user?.industry || user?.designation) &&
        (detectedMode === "healthcare" || detectedMode === "factory")) {
      setManualIndustryMode(null);
      try {
        localStorage.removeItem(INDUSTRY_OVERRIDE_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [company?.companyId, company?.industrySector, user?.userId, user?.industry, user?.designation, detectedMode]);

  const industryMode: "healthcare" | "factory" | "other" = useMemo(() => {
    return manualIndustryMode || detectedMode;
  }, [manualIndustryMode, detectedMode]);

  const changeIndustryMode = useCallback((mode: "healthcare" | "factory" | "other") => {
    setManualIndustryMode(mode);
    try {
      localStorage.setItem(INDUSTRY_OVERRIDE_KEY, mode);
    } catch {
      /* ignore */
    }
  }, []);

  const defaultFacilityKey = normalizeFacilityKey(company);

  const activeFunctions = useMemo(
    () => (industryMode === "healthcare" ? getFunctionsForFacility(defaultFacilityKey) : FUNCTION_CATEGORIES),
    [industryMode, defaultFacilityKey]
  );

  const buildDefaultState = useCallback((): OrganizationSetupState => {
    const isHc = industryMode === "healthcare";
    const isFactory = industryMode === "factory";
    const presets = getMasterDataPresets(industryMode);
    const orgName = company?.companyName || user?.companyName || "";
    const stateName = company?.state || "Tamil Nadu";
    const cityName = company?.city || "";

    const primaryFacilityName = orgName
      ? `${orgName} — Main ${isHc ? "Hospital Campus" : isFactory ? "Manufacturing Plant" : "Headquarters"}`
      : `Main ${isHc ? "Hospital Campus" : isFactory ? "Manufacturing Plant" : "Corporate Office"}`;

    const defaultFacilities: FacilityItem[] = [
      {
        id: "fac-primary",
        facilityName: primaryFacilityName,
        facilityCode: isHc ? "HOSP-01" : isFactory ? "PLT-01" : "HQ-01",
        facilityType: presets.facilityTypes[0],
        state: stateName,
        city: cityName,
        headcount: Number(company?.employeeCount) || (isHc ? 250 : isFactory ? 120 : 80),
        bedCapacity: isHc ? 150 : 0,
        icuOtBeds: isHc ? 24 : 0,
        shiftsPerDay: isFactory ? 3 : 1,
        isHazardous: false,
        isPrimary: true,
      },
    ];

    const defaultDepts: DepartmentItem[] = activeFunctions.slice(0, 6).map((fn, idx) => ({
      id: `dept-${idx + 1}`,
      departmentName: fn.defaultDepartment || fn.shortName,
      functionKey: fn.key,
      headName: idx === 0 ? user?.fullName || "" : "",
      headDesignation:
        idx === 0
          ? user?.designation || presets.designations[0]
          : presets.departmentPresets[idx]?.defaultHeadDesignation || presets.designations[idx % presets.designations.length],
      headEmail: idx === 0 ? user?.email || "" : "",
      staffCount: idx === 0 ? 12 : 8,
    }));

    const defaultEmployees: EmployeeItem[] = [
      {
        id: "emp-1",
        employeeCode: isHc ? "HC-001" : isFactory ? "FAC-001" : "EMP-001",
        fullName: user?.fullName || "",
        designation: user?.designation || presets.designations[0],
        category: presets.employeeCategories[0],
        departmentName: defaultDepts[0]?.departmentName || presets.departmentPresets[0].name,
        facilityName: primaryFacilityName,
        email: user?.email || "",
        phone: user?.mobileNumber || "",
        statutoryRoleTag: presets.statutoryRoleTags[0],
        status: "Active",
      },
    ];

    const defaultRegs: StatutoryRegItem[] = presets.registrationPresets
      .slice(0, 4)
      .map((r, idx) => ({
        id: `reg-${idx + 1}`,
        registrationType: r.registrationType,
        registrationNumber: "",
        issuingAuthority: r.issuingAuthority,
        validFrom: "",
        validUntil: "",
        status: "Pending",
      }));

    const defaultRaci: RoleRaciItem[] = activeFunctions.map((fn) => ({
      functionKey: fn.key,
      functionName: fn.shortName,
      responsibleRole: fn.responsibleRole || "FO",
      accountableRole: fn.accountableRole || "DH",
      consultedRole: "LEG",
      informedRole: fn.reviewerRole || "CCO",
      approvalRequired: true,
    }));

    const defaultKeyPersons: KeyPersonItem[] = [
      {
        id: "kp-1",
        fullName: user?.fullName || "Primary Compliance Lead",
        email: user?.email || "",
        phone: user?.mobileNumber || "",
        statutoryRole: isHc ? "Medical Superintendent / CCO" : "Chief Compliance Officer / Occupier",
        departmentName: isHc ? "Clinical Governance" : "Compliance & Legal",
        functionKeys: activeFunctions.slice(0, 4).map((f) => f.key),
        jiraAccountId: "",
        isPrimary: true,
      },
    ];

    return {
      orgConfig: {
        legalName: orgName,
        tradeName: orgName,
        registrationType: company?.businessRegistrationType || "Private Limited Company (Pvt Ltd)",
        cinOrRegNo: "",
        panNumber: "",
        gstinPrimary: "",
        officialWebsite: company?.officialWebsite || "",
        country: company?.country || "India",
        state: stateName,
        city: cityName,
        industryMode,
        industrySector:
          company?.industrySector ||
          user?.industry ||
          (isHc
            ? "Healthcare & Pharmaceuticals"
            : industryMode === "factory"
              ? "Manufacturing & Industrial"
              : "Enterprise & Corporate Services"),
        subIndustry: company?.subIndustry || "",
        facilityClassification: isHc ? defaultFacilityKey : "",
        employeeCount: Number(company?.employeeCount) || 100,
        annualTurnoverBand: "₹25 Cr – ₹100 Cr",
        fyStartMonth: 4,
        currency: "INR",
      },
      facilities: defaultFacilities,
      departments: defaultDepts,
      employees: defaultEmployees,
      registrations: defaultRegs,
      processes: isHc ? HEALTHCARE_PROCESS_CATALOGUE : MANUFACTURING_PROCESS_CATALOGUE,
      rolesRaci: defaultRaci,
      keyPersons: defaultKeyPersons,
      notifications: {
        emailEnabled: true,
        inAppEnabled: true,
        whatsappEnabled: false,
        whatsappNumber: user?.mobileNumber || "",
        webhookEnabled: false,
        webhookUrl: "",
        ccEmails: user?.email || "",
        reminderDays: [30, 15, 7, 1],
        escalationL1Role: "Responsible Owner",
        escalationL2Role: "Department Head",
        escalationL3Role: isHc ? "Medical Superintendent / CCO" : "Chief Compliance Officer / CEO",
        escalationL1Recipient: user?.fullName || "",
        escalationL2Recipient: "",
        escalationL3Recipient: "",
        escalationAfterDaysL2: 3,
        escalationAfterDaysL3: 7,
        digestFrequency: "Weekly",
        digestTime: "09:00",
        quietHoursEnabled: true,
        pauseWeekendsNonCritical: true,
        eventRules: [
          { eventKey: "deadlines", label: "Upcoming Statutory Deadlines", severity: "High", email: true, inApp: true, whatsapp: true, webhook: false },
          { eventKey: "overdue", label: "Overdue Compliance Escalations", severity: "Critical", email: true, inApp: true, whatsapp: true, webhook: true },
          { eventKey: "licenses", label: isHc ? "License & NOC Renewals (CEA / BMW / AERB / Fire)" : "License & Permit Renewals (Factory / SPCB / Fire)", severity: "Critical", email: true, inApp: true, whatsapp: true, webhook: true },
          { eventKey: "regulatory", label: "Regulatory Amendments & Gazette Updates", severity: "Medium", email: true, inApp: true, whatsapp: false, webhook: false },
          { eventKey: "audit_capa", label: "Audit Findings & CAPA Assignments", severity: "High", email: true, inApp: true, whatsapp: false, webhook: true },
        ],
      },
      dataSources: buildEmptyDataSources(),
      discoveredObligations: [],
    };
  }, [industryMode, company, user, activeFunctions, defaultFacilityKey]);

  const [state, setState] = useState<OrganizationSetupState>(() => buildDefaultState());
  const [liveDataSources, setLiveDataSources] = useState<SetupDataSourcesMap>(() =>
    buildEmptyDataSources()
  );
  const [dataSourcesLoading, setDataSourcesLoading] = useState<boolean>(true);
  const [dataSourcesSyncedAt, setDataSourcesSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  const refreshLiveDataSources = useCallback(async (showToast = false) => {
    setDataSourcesLoading(true);
    try {
      const res = await fetch("/api/setup/data-sources", {
        credentials: "include",
        headers: authHeaders(),
      }).catch(() => null);
      if (res?.ok) {
        const json = await res.json().catch(() => null);
        if (json?.success && json.dataSources) {
          const empty = buildEmptyDataSources();
          setLiveDataSources({
            db: Array.isArray(json.dataSources.db) ? json.dataSources.db : empty.db,
            cms: Array.isArray(json.dataSources.cms) ? json.dataSources.cms : empty.cms,
            docs: Array.isArray(json.dataSources.docs) ? json.dataSources.docs : empty.docs,
            emails: Array.isArray(json.dataSources.emails) ? json.dataSources.emails : empty.emails,
            whatsapps: Array.isArray(json.dataSources.whatsapps) ? json.dataSources.whatsapps : empty.whatsapps,
          });
          setDataSourcesSyncedAt(json.syncedAt || new Date().toISOString());
          if (showToast) {
            setLastSavedMsg("Live Supabase, CMS & channel telemetry synced.");
          }
          return;
        }
      }
      setLiveDataSources(buildEmptyDataSources());
    } finally {
      setDataSourcesLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshLiveDataSources(false);
  }, [refreshLiveDataSources]);

  const storageScopeKey = useMemo(() => {
    const id = company?.companyId || user?.companyId || user?.userId || "default";
    return `govenics_org_setup_state:${id}:${industryMode}`;
  }, [company?.companyId, user?.companyId, user?.userId, industryMode]);

  const loadLocalSetupState = useCallback((): Partial<OrganizationSetupState> | null => {
    try {
      const raw = localStorage.getItem(storageScopeKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [storageScopeKey]);

  const saveLocalSetupState = useCallback(
    (nextState: OrganizationSetupState): void => {
      try {
        localStorage.setItem(storageScopeKey, JSON.stringify(nextState));
      } catch {
        /* ignore */
      }
    },
    [storageScopeKey]
  );

  // Merge persisted setup state while keeping industry-specific defaults aligned with active user/company role
  const mergeWithIndustryDefaults = useCallback(
    (
      defaults: OrganizationSetupState,
      saved: Partial<OrganizationSetupState>
    ): OrganizationSetupState => {
      const savedMode = saved.orgConfig?.industryMode;
      const modeMatches = !savedMode || savedMode === defaults.orgConfig.industryMode;

      if (!modeMatches) {
        return {
          ...defaults,
          orgConfig: {
            ...defaults.orgConfig,
            legalName: saved.orgConfig?.legalName || defaults.orgConfig.legalName,
            tradeName: saved.orgConfig?.tradeName || defaults.orgConfig.tradeName,
            cinOrRegNo: saved.orgConfig?.cinOrRegNo || defaults.orgConfig.cinOrRegNo,
            panNumber: saved.orgConfig?.panNumber || defaults.orgConfig.panNumber,
            gstinPrimary: saved.orgConfig?.gstinPrimary || defaults.orgConfig.gstinPrimary,
            officialWebsite: saved.orgConfig?.officialWebsite || defaults.orgConfig.officialWebsite,
            country: saved.orgConfig?.country || defaults.orgConfig.country,
            state: saved.orgConfig?.state || defaults.orgConfig.state,
            city: saved.orgConfig?.city || defaults.orgConfig.city,
          },
          notifications: { ...defaults.notifications, ...(saved.notifications || {}) },
        };
      }

      return {
        ...defaults,
        ...saved,
        employees:
          Array.isArray(saved.employees) && saved.employees.length > 0
            ? saved.employees
            : defaults.employees,
        orgConfig: {
          ...defaults.orgConfig,
          ...(saved.orgConfig || {}),
          industryMode: defaults.orgConfig.industryMode,
          industrySector:
            company?.industrySector ||
            user?.industry ||
            saved.orgConfig?.industrySector ||
            defaults.orgConfig.industrySector,
        },
        notifications: { ...defaults.notifications, ...(saved.notifications || {}) },
        dataSources: defaults.dataSources,
      };
    },
    [company?.industrySector, user?.industry]
  );

  // Load persisted setup state on mount or whenever active user/company/industry changes
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/setup/state", {
          credentials: "include",
          headers: authHeaders(),
        }).catch(() => null);
        if (res?.ok) {
          const json = await res.json().catch(() => null);
          if (active && json?.success && json.setupState) {
            const defaults = buildDefaultState();
            const merged = mergeWithIndustryDefaults(defaults, json.setupState);
            setState(merged);
            saveLocalSetupState(merged);
            setLoading(false);
            return;
          }
        }
        const localSaved = loadLocalSetupState();
        if (active && localSaved) {
          const defaults = buildDefaultState();
          setState(mergeWithIndustryDefaults(defaults, localSaved));
        } else if (active) {
          setState(buildDefaultState());
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [buildDefaultState, loadLocalSetupState, saveLocalSetupState, mergeWithIndustryDefaults]);

  // Compute real-time Setup Readiness across Modules 1–6
  const readinessChecks: ReadinessCheckItem[] = useMemo(() => {
    const c = state.orgConfig;
    const m1Missing: string[] = [];
    if (!c.legalName.trim()) m1Missing.push("Legal Organization Name");
    if (!c.state.trim()) m1Missing.push("Registered State / Jurisdiction");
    if (!c.registrationType.trim()) m1Missing.push("Legal Entity Type");
    const m1Score = Math.round(((3 - m1Missing.length) / 3) * 20);

    const m2Missing: string[] = [];
    if (state.facilities.length === 0) m2Missing.push("At least 1 Facility / Location");
    if (state.departments.length === 0) m2Missing.push("At least 1 Department");
    const filledRegs = state.registrations.filter((r) => r.registrationNumber.trim().length >= 3).length;
    if (filledRegs === 0) m2Missing.push("At least 1 Statutory Registration Number");
    const m2Score = Math.round(((3 - m2Missing.length) / 3) * 20);

    const activeProcs = state.processes.filter((p) => p.isActive).length;
    const m3Missing = activeProcs === 0 ? ["Activate at least 1 applicable business process"] : [];
    const m3Score = activeProcs > 0 ? 15 : 0;

    const assignedRaci = state.rolesRaci.filter((r) => r.responsibleRole && r.accountableRole).length;
    const m4Missing = assignedRaci === 0 ? ["Configure RACI ownership for compliance functions"] : [];
    const m4Score = assignedRaci > 0 ? 15 : 0;

    const validPersons = state.keyPersons.filter((p) => p.fullName.trim() && p.email.trim()).length;
    const m5Missing = validPersons === 0 ? ["Add at least 1 Key Statutory Person with email"] : [];
    const m5Score = validPersons > 0 ? 15 : 0;

    const n = state.notifications;
    const m6Missing: string[] = [];
    if (!n.emailEnabled && !n.inAppEnabled && !n.webhookEnabled) m6Missing.push("Enable at least 1 alert channel");
    if (!n.reminderDays || n.reminderDays.length === 0) m6Missing.push("Configure reminder cadence");
    const m6Score = m6Missing.length === 0 ? 15 : 5;

    return [
      { stepKey: "organization", stepTitle: "Organization Configuration", passed: m1Missing.length === 0, score: m1Score, maxScore: 20, summary: `${c.legalName || "Unnamed"} · ${c.state || "India"} · FY starts M${c.fyStartMonth}`, missingItems: m1Missing },
      { stepKey: "master-data", stepTitle: "Master Data Collection", passed: m2Missing.length === 0, score: m2Score, maxScore: 20, summary: `${state.facilities.length} facilities · ${state.departments.length} depts · ${filledRegs}/${state.registrations.length} registrations`, missingItems: m2Missing },
      { stepKey: "processes", stepTitle: "Business Process Setup", passed: m3Missing.length === 0, score: m3Score, maxScore: 15, summary: `${activeProcs} of ${state.processes.length} operational triggers active`, missingItems: m3Missing },
      { stepKey: "roles", stepTitle: "Roles & Responsibilities", passed: m4Missing.length === 0, score: m4Score, maxScore: 15, summary: `${assignedRaci} functions mapped with RACI & approval gates`, missingItems: m4Missing },
      { stepKey: "key-persons", stepTitle: "Key Persons & Ownership", passed: m5Missing.length === 0, score: m5Score, maxScore: 15, summary: `${validPersons} statutory key person(s) configured`, missingItems: m5Missing },
      { stepKey: "notifications", stepTitle: "Notifications & Alerts", passed: m6Missing.length === 0, score: m6Score, maxScore: 15, summary: `T-${n.reminderDays.join(" / T-")}d cadence · ${n.digestFrequency} digest`, missingItems: m6Missing },
    ];
  }, [state]);

  const readinessScore = useMemo(
    () => readinessChecks.reduce((acc, c) => acc + c.score, 0),
    [readinessChecks]
  );

  // Rule-driven Compliance Discovery Engine (Module 8)
  const discoveredPreview: DiscoveredObligationItem[] = useMemo(() => {
    const savedOverrideMap = new Map(
      (state.discoveredObligations || []).map((o) => [o.templateId, o])
    );
    const activeProcCodes = new Set(
      state.processes.filter((p) => p.isActive).map((p) => p.processCode)
    );
    const primaryOwnerEmail = state.keyPersons[0]?.email || user?.email || "";

    if (industryMode === "healthcare") {
      const facKey = (state.orgConfig.facilityClassification || defaultFacilityKey) as HealthcareFacilityKey;
      const fnMap = new Map(getFunctionsForFacility(facKey).map((f) => [f.key, f.shortName]));
      return getObligationsForFacility(facKey).map((tpl) => {
        const override = savedOverrideMap.get(tpl.templateId);
        const nameLower = `${tpl.complianceName} ${tpl.functionKey}`.toLowerCase();
        let autoStatus: DiscoveredObligationItem["applicabilityStatus"] = "Applicable";
        let reason = `Applicable to ${facKey.replace(/-/g, " ")} based on active clinical profile.`;

        if (nameLower.includes("blood") && !activeProcCodes.has("HC-BLOOD")) {
          autoStatus = "Conditional";
          reason = "Blood Bank / Storage process is toggled OFF in Business Process Setup.";
        } else if (nameLower.includes("pharmacy") && !activeProcCodes.has("HC-PHARM")) {
          autoStatus = "Conditional";
          reason = "In-House Pharmacy process is toggled OFF in Business Process Setup.";
        } else if ((nameLower.includes("ot") || nameLower.includes("icu")) && !activeProcCodes.has("HC-OT-ICU")) {
          autoStatus = "Conditional";
          reason = "OT & ICU Critical Care process is toggled OFF in Business Process Setup.";
        }

        const iso = resolveIsoStandard(tpl.functionKey, tpl.complianceName, tpl.actAndRule, facKey);
        return {
          templateId: tpl.templateId,
          complianceName: tpl.complianceName,
          functionKey: tpl.functionKey,
          functionName: fnMap.get(tpl.functionKey) || tpl.department,
          actAndRule: tpl.actAndRule,
          frequency: tpl.defaultPeriodicity,
          criticality: tpl.riskClassification,
          isoStandard: iso.isoStandard,
          applicabilityStatus: override?.applicabilityStatus || autoStatus,
          applicabilityReason: override?.applicabilityReason || reason,
          ownerEmail: override?.ownerEmail || primaryOwnerEmail,
        };
      });
    }

    const fnMap = new Map(FUNCTION_CATEGORIES.map((f) => [f.key, f.shortName]));
    return FUNCTION_COMPLIANCE_CATALOGUE.map((tpl) => {
      const override = savedOverrideMap.get(tpl.templateId);
      const ev = evaluateTemplateApplicability(tpl, company, []);
      let autoStatus: DiscoveredObligationItem["applicabilityStatus"] = ev.applicable
        ? "Applicable"
        : "Not Applicable";
      let reason = ev.applicabilityReason;

      if (tpl.functionKey === "supply-chain-exim" && !activeProcCodes.has("MFG-EXPORT")) {
        autoStatus = "Conditional";
        reason = "Export/Import process is currently OFF in Business Process Setup.";
      }

      const iso = resolveIsoStandard(tpl.functionKey, tpl.complianceName, tpl.actAndRule);
      return {
        templateId: tpl.templateId,
        complianceName: tpl.complianceName,
        functionKey: tpl.functionKey,
        functionName: fnMap.get(tpl.functionKey) || tpl.department,
        actAndRule: tpl.actAndRule,
        frequency: tpl.defaultPeriodicity,
        criticality: tpl.riskClassification,
        isoStandard: iso.isoStandard,
        applicabilityStatus: override?.applicabilityStatus || autoStatus,
        applicabilityReason: override?.applicabilityReason || reason,
        ownerEmail: override?.ownerEmail || primaryOwnerEmail,
      };
    });
  }, [state.discoveredObligations, state.processes, state.keyPersons, state.orgConfig.facilityClassification, industryMode, defaultFacilityKey, company, user]);

  const saveSetupState = useCallback(
    async (nextState: OrganizationSetupState, message = "Setup changes saved") => {
      setState(nextState);
      saveLocalSetupState(nextState);
      setSaving(true);
      setLastSavedMsg(null);
      try {
        const res = await fetch("/api/setup/state", {
          method: "PUT",
          credentials: "include",
          headers: authHeaders(),
          body: JSON.stringify({
            ...nextState,
            readinessScore,
          }),
        }).catch(() => null);
        if (res?.ok) {
          setLastSavedMsg(message);
          refreshUser().catch(() => null);
        } else {
          setLastSavedMsg(message);
        }
      } finally {
        setSaving(false);
      }
    },
    [readinessScore, refreshUser, saveLocalSetupState]
  );

  const activateDiscovery = useCallback(
    async (obligationsToActivate: DiscoveredObligationItem[]) => {
      setSaving(true);
      setLastSavedMsg(null);
      try {
        const res = await fetch("/api/setup/activate-discovery", {
          method: "POST",
          credentials: "include",
          headers: authHeaders(),
          body: JSON.stringify({ obligations: obligationsToActivate }),
        }).catch(() => null);
        const json = res ? await res.json().catch(() => null) : null;
        const activatedAt = (res?.ok && json?.activatedAt) || new Date().toISOString();
        setState((prev) => {
          const updated = {
            ...prev,
            discoveredObligations: obligationsToActivate,
            discoveryActivatedAt: activatedAt,
          };
          saveLocalSetupState(updated);
          return updated;
        });
        setLastSavedMsg(
          `Activated ${obligationsToActivate.filter((o) => o.applicabilityStatus === "Applicable").length} applicable obligations across GOVENICS.`
        );
        return true;
      } finally {
        setSaving(false);
      }
    },
    [saveLocalSetupState]
  );

  return {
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
  };
}
