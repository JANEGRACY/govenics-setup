// src/utils/isoResolver.ts
// Lightweight ISO standard resolver for Compliance Discovery (Module 8).

import type { HealthcareFacilityKey } from "@/data/healthcareComplianceCatalogue";

export function resolveIsoStandard(
  functionKey: string,
  complianceName: string,
  actAndRule: string,
  facilityKey?: HealthcareFacilityKey
): { isoStandard: string; isoClause: string } {
  const text = `${functionKey} ${complianceName} ${actAndRule}`.toLowerCase();
  if (
    facilityKey === "diagnostic-labs" ||
    /nabl|pathology|laboratory|diagnostic|iqc|eqc|sample|biosafety/.test(text)
  ) {
    return { isoStandard: "ISO 15189:2022", isoClause: "Clause 6.4 / 7.3" };
  }
  if (
    /cyber|dpdp|data privacy|information security|cert-in|medical record|ehr|abdm|telemedicine|it act/.test(
      text
    )
  ) {
    return { isoStandard: "ISO/IEC 27001:2022", isoClause: "Annex A.5 / A.8" };
  }
  if (
    /biomedical waste|bmw|environment|pollution|emission|effluent|stp|etp|hazardous waste|e-waste|plastic|esg|carbon/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 14001:2015", isoClause: "Clause 6.1.3 / 8.1" };
  }
  if (
    /fire|electrical|safety|boiler|factory|occupational|osha|lift|oxygen|manifold|needle|immunization|radiation|aerb|ehs|ppe/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 45001:2018", isoClause: "Clause 6.1.3 / 8.1" };
  }
  if (
    /medical equipment|medical device|calibration|biomedical eng|blood bank|pharmacy|drug|ndps|pvpi|cold-chain/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 13485:2016", isoClause: "Clause 7.5 / 7.6" };
  }
  if (/disaster|emergency|code blue|code red|continuity|bcp/.test(text)) {
    return { isoStandard: "ISO 22301:2019", isoClause: "Clause 8.4" };
  }
  if (
    /quality|nabh|accreditation|infection|hai|clinical|patient|ot |icu |steril|hygiene|audit|capa/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 9001:2015", isoClause: "Clause 8.5 / 9.1" };
  }
  if (/supply chain|procurement|vendor|customs|export|import|logistics/.test(text)) {
    return { isoStandard: "ISO 28000:2022", isoClause: "Clause 8.1" };
  }
  if (/labour|hr|epf|esic|wage|bonus|gratuity|posh|contract labour|maternity|shops/.test(text)) {
    return { isoStandard: "ISO 45001:2018", isoClause: "Clause 5.4 / 7.2" };
  }
  if (/risk|enterprise risk|insurance/.test(text)) {
    return { isoStandard: "ISO 31000:2018", isoClause: "Clause 6.4" };
  }
  return { isoStandard: "ISO 37301:2021", isoClause: "Clause 4.5 / 8.1" };
}
