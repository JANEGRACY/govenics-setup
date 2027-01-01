// src/data/masterDataPresets.ts
// Sector-aware presets (Facilities, Departments, Employee Designations, Categories & Statutory Licenses)
// for Module 2: Master Data Collection across Healthcare, Manufacturing/Factory, and Enterprise modes.

export type IndustryMode = "healthcare" | "factory" | "other";

export interface MasterDataPresetProfile {
  mode: IndustryMode;
  badgeLabel: string;
  facilityTabLabel: string;
  facilitySingular: string;
  facilityTypes: string[];
  departmentPresets: Array<{ name: string; defaultHeadDesignation: string }>;
  designations: string[];
  employeeCategories: string[];
  statutoryRoleTags: string[];
  registrationPresets: Array<{
    registrationType: string;
    issuingAuthority: string;
  }>;
}

export const HEALTHCARE_MASTER_PRESETS: MasterDataPresetProfile = {
  mode: "healthcare",
  badgeLabel: "Healthcare & Clinical Profile",
  facilityTabLabel: "Hospitals & Clinical Units",
  facilitySingular: "Hospital / Clinical Unit",
  facilityTypes: [
    "Multi-Specialty Hospital",
    "Tertiary Care / Teaching Hospital",
    "Small Hospital / Nursing Home (≤50 Beds)",
    "Diagnostic Laboratory & Pathology",
    "Radiology & Imaging Centre",
    "Day-Care / Ambulatory Surgical Centre",
    "Blood Bank / Blood Storage Unit",
    "Outpatient Specialty Clinic",
  ],
  departmentPresets: [
    { name: "Clinical Governance & Medical Admin", defaultHeadDesignation: "Medical Superintendent (MS)" },
    { name: "Nursing & Patient Care", defaultHeadDesignation: "Nursing Superintendent" },
    { name: "Infection Prevention & Control (IPC)", defaultHeadDesignation: "Infection Control Officer (ICO)" },
    { name: "Operation Theatre (OT) & ICU", defaultHeadDesignation: "Head of Critical Care & OT" },
    { name: "Pharmacy & Controlled Drugs (NDPS)", defaultHeadDesignation: "Chief Pharmacist / NDPS Custodian" },
    { name: "Pathology & Diagnostic Lab", defaultHeadDesignation: "Lab Director / Chief Pathologist" },
    { name: "Radiology & Imaging (AERB/PCPNDT)", defaultHeadDesignation: "Radiation Safety Officer (RSO)" },
    { name: "Biomedical Engineering", defaultHeadDesignation: "Biomedical Engineering Lead" },
    { name: "Biomedical Waste & Housekeeping", defaultHeadDesignation: "BMW & Facility Safety Officer" },
    { name: "Medical Records (MRD) & ABDM/IT", defaultHeadDesignation: "MRD & Data Protection Officer" },
    { name: "HR, Credentials & Statutory Payroll", defaultHeadDesignation: "HR & Credentialing Manager" },
    { name: "Hospital Finance & Taxation", defaultHeadDesignation: "Hospital Finance & GST Controller" },
  ],
  designations: [
    "Medical Superintendent (MS)",
    "Hospital Director / Occupier",
    "Chief Medical Officer (CMO)",
    "Nursing Superintendent",
    "Infection Control Officer (ICO)",
    "Head of Critical Care & OT",
    "Chief Pharmacist / NDPS Custodian",
    "Radiation Safety Officer (RSO)",
    "Lab Director / Chief Pathologist",
    "Biomedical Engineering Lead",
    "Quality & NABH Accreditation Coordinator",
    "BMW & Facility Safety Officer",
    "MRD & Data Protection Officer",
    "Emergency / Casualty Medical Officer",
    "HR & Credentialing Manager",
    "Hospital Finance & GST Controller",
    "Staff Nurse / Clinical Officer",
    "Lab Technician / Radiographer",
  ],
  employeeCategories: [
    "Clinical & Medical",
    "Nursing & Allied Health",
    "Diagnostics & Laboratory",
    "Pharmacy & Controlled Drugs",
    "Biomedical, BMW & Safety",
    "Quality, MRD & IT",
    "Admin, HR & Finance",
  ],
  statutoryRoleTags: [
    "Statutory Occupier / Director",
    "Medical / Clinical Lead",
    "Department Head (Accountable)",
    "Compliance Owner (Responsible)",
    "Safety / Quality Officer",
    "Clinical / Operational Staff",
  ],
  registrationPresets: [
    { registrationType: "Clinical Establishment Registration (CEA)", issuingAuthority: "State Directorate of Medical Services" },
    { registrationType: "Bio-Medical Waste (BMW) Authorization", issuingAuthority: "State Pollution Control Board (SPCB)" },
    { registrationType: "Fire Safety NOC", issuingAuthority: "State Fire & Rescue Services" },
    { registrationType: "Hospital / Retail Drug License (Form 20/21)", issuingAuthority: "State Drugs Control Department" },
    { registrationType: "AERB Radiation Safety Registration (eLORA)", issuingAuthority: "Atomic Energy Regulatory Board (AERB)" },
    { registrationType: "PCPNDT Ultrasound Registration", issuingAuthority: "District Appropriate Authority (PCPNDT)" },
    { registrationType: "SPCB Consent to Operate (ETP / STP)", issuingAuthority: "State Pollution Control Board (SPCB)" },
    { registrationType: "Blood Bank / Blood Storage License", issuingAuthority: "CDSCO / State Blood Transfusion Council" },
    { registrationType: "PESO Medical Gas Cylinder / Manifold License", issuingAuthority: "PESO (Petroleum & Explosives Safety Org)" },
    { registrationType: "NABH / NABL Accreditation Certificate", issuingAuthority: "Quality Council of India (QCI)" },
    { registrationType: "EPF & ESIC Establishment Code", issuingAuthority: "EPFO / ESIC" },
    { registrationType: "GST Registration (GSTIN)", issuingAuthority: "CBIC / State GST" },
  ],
};

export const FACTORY_MASTER_PRESETS: MasterDataPresetProfile = {
  mode: "factory",
  badgeLabel: "Manufacturing & Factory Profile",
  facilityTabLabel: "Plants & Factory Units",
  facilitySingular: "Plant / Factory Unit",
  facilityTypes: [
    "Main Manufacturing Plant",
    "Assembly & Production Unit",
    "Hazardous Chemical / Explosive Storage Unit",
    "R&D & Quality Testing Laboratory",
    "Logistics Hub & Bonded Warehouse",
    "Captive Power / Boiler House",
    "Regional Branch / Corporate Office",
  ],
  departmentPresets: [
    { name: "Production & Plant Operations", defaultHeadDesignation: "Plant Head / Factory Manager (Sec 7)" },
    { name: "EHS & Industrial Safety", defaultHeadDesignation: "EHS & Industrial Safety Officer" },
    { name: "Quality Assurance & Calibration", defaultHeadDesignation: "Quality Assurance (QMS) Manager" },
    { name: "Maintenance, Boiler & Utilities", defaultHeadDesignation: "Maintenance & Electrical Safety Engineer" },
    { name: "HR, Payroll & Contract Labour", defaultHeadDesignation: "HR & Industrial Relations Manager" },
    { name: "Supply Chain, Stores & EXIM", defaultHeadDesignation: "Supply Chain & EXIM Manager" },
    { name: "Finance, Accounts & GST", defaultHeadDesignation: "Finance & Tax Controller (FCO)" },
    { name: "Legal, Secretarial & Regulatory", defaultHeadDesignation: "Chief Compliance Officer (CCO)" },
    { name: "IT, OT & Cybersecurity", defaultHeadDesignation: "IT & Data Protection Officer" },
  ],
  designations: [
    "Factory Occupier / Managing Director",
    "Plant Head / Factory Manager (Sec 7)",
    "Chief Compliance Officer (CCO)",
    "EHS & Industrial Safety Officer",
    "Quality Assurance (QMS) Manager",
    "Maintenance & Electrical Safety Engineer",
    "Boiler Operation Engineer (IBR)",
    "Shift Production Supervisor",
    "HR & Industrial Relations Manager",
    "Contract Labour Compliance Officer",
    "Fire & Emergency Safety Warden",
    "Supply Chain & EXIM Manager",
    "Finance & Tax Controller (FCO)",
    "Company Secretary / Legal Counsel",
    "IT & Data Protection Officer",
    "Plant Operator / Technician",
  ],
  employeeCategories: [
    "Plant & Production",
    "EHS & Industrial Safety",
    "Quality & Calibration",
    "Maintenance & Utilities",
    "HR & Contract Labour",
    "Supply Chain & EXIM",
    "Finance, Legal & IT",
  ],
  statutoryRoleTags: [
    "Factory Occupier / Director",
    "Factory Manager (Sec 7)",
    "Department Head (Accountable)",
    "Compliance Owner (Responsible)",
    "EHS / Safety Officer",
    "Plant / Operational Staff",
  ],
  registrationPresets: [
    { registrationType: "Factory License (Factories Act 1948)", issuingAuthority: "Directorate of Industrial Safety & Health (DISH)" },
    { registrationType: "SPCB Consent to Operate (Air & Water CTO)", issuingAuthority: "State Pollution Control Board (SPCB)" },
    { registrationType: "Hazardous Waste Management Authorization", issuingAuthority: "State Pollution Control Board (SPCB)" },
    { registrationType: "Fire Safety NOC", issuingAuthority: "State Fire & Rescue Services" },
    { registrationType: "GST Registration (GSTIN)", issuingAuthority: "CBIC / State GST" },
    { registrationType: "EPF & ESIC Establishment Code", issuingAuthority: "EPFO / ESIC" },
    { registrationType: "CLRA Contract Labour Principal Employer Reg.", issuingAuthority: "State Labour Department" },
    { registrationType: "PESO Explosive / Petroleum Storage License", issuingAuthority: "PESO (Petroleum & Explosives Safety Org)" },
    { registrationType: "IBR Boiler Operation Certificate", issuingAuthority: "Chief Inspector of Boilers" },
    { registrationType: "IEC Import-Export Code", issuingAuthority: "DGFT (Directorate General of Foreign Trade)" },
    { registrationType: "Legal Metrology / Weights & Measures", issuingAuthority: "Controller of Legal Metrology" },
    { registrationType: "ISO 9001 / 14001 / 45001 Certification", issuingAuthority: "Accredited Certification Body" },
  ],
};

export const ENTERPRISE_MASTER_PRESETS: MasterDataPresetProfile = {
  mode: "other",
  badgeLabel: "Enterprise & Corporate Profile",
  facilityTabLabel: "Offices & Operating Units",
  facilitySingular: "Office / Operating Unit",
  facilityTypes: [
    "Corporate Headquarters",
    "Regional Delivery Centre",
    "Branch Office",
    "Data Centre / Cloud Operations Hub",
    "Customer Support & Operations Centre",
    "Warehouse / Fulfillment Unit",
  ],
  departmentPresets: [
    { name: "Legal & Regulatory Compliance", defaultHeadDesignation: "Chief Compliance Officer (CCO)" },
    { name: "Human Resources & Payroll", defaultHeadDesignation: "VP / Head of Human Resources" },
    { name: "Finance, Accounts & Taxation", defaultHeadDesignation: "Chief Financial Officer / FCO" },
    { name: "IT, InfoSec & Data Privacy", defaultHeadDesignation: "CISO / Data Protection Officer" },
    { name: "Operations & Administration", defaultHeadDesignation: "Head of Operations & Facilities" },
    { name: "Corporate Secretarial & Governance", defaultHeadDesignation: "Company Secretary" },
  ],
  designations: [
    "Managing Director / CEO",
    "Chief Compliance Officer (CCO)",
    "Chief Financial Officer / FCO",
    "CISO / Data Protection Officer",
    "VP / Head of Human Resources",
    "Company Secretary / General Counsel",
    "Head of Operations & Facilities",
    "Internal Audit Manager",
    "Compliance Manager",
    "HR & Payroll Specialist",
    "Finance & GST Officer",
    "IT Security Engineer",
  ],
  employeeCategories: [
    "Executive & Governance",
    "Legal & Compliance",
    "HR & People Ops",
    "Finance & Taxation",
    "IT & Information Security",
    "Operations & Facilities",
  ],
  statutoryRoleTags: [
    "Director / Authorized Signatory",
    "Chief Compliance Officer",
    "Department Head (Accountable)",
    "Compliance Owner (Responsible)",
    "Auditor / Reviewer",
    "Operational Staff",
  ],
  registrationPresets: [
    { registrationType: "Shops & Establishment Registration", issuingAuthority: "State Labour Department" },
    { registrationType: "GST Registration (GSTIN)", issuingAuthority: "CBIC / State GST" },
    { registrationType: "EPF & ESIC Establishment Code", issuingAuthority: "EPFO / ESIC" },
    { registrationType: "Professional Tax Registration (PTEC/PTRC)", issuingAuthority: "State Commercial Taxes Dept" },
    { registrationType: "Fire Safety & Occupancy NOC", issuingAuthority: "State Fire & Rescue Services" },
    { registrationType: "ISO 27001 Information Security Cert.", issuingAuthority: "Accredited Certification Body" },
    { registrationType: "STPI / SEZ / MSME Udyam Registration", issuingAuthority: "Ministry of MSME / STPI" },
  ],
};

export function getMasterDataPresets(mode: IndustryMode): MasterDataPresetProfile {
  if (mode === "healthcare") return HEALTHCARE_MASTER_PRESETS;
  if (mode === "factory") return FACTORY_MASTER_PRESETS;
  return ENTERPRISE_MASTER_PRESETS;
}
