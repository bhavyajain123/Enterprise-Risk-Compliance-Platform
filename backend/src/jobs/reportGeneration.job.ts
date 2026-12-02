import Risk from "../models/Risk.js";
import Compliance from "../models/Compliance.js";
import Audit from "../models/Audit.js";
import redis from "../config/redis.js";
import {getOrganizationReportData} from "../services/reportService.js";

const REPORT_TTL = 7 * 24 * 60 * 60;

export const runReportGenerationJob = async (): Promise<void> => {
  try {
    const [riskOrganizations, complianceOrganizations, auditOrganizations] =
      await Promise.all([
        Risk.distinct("organization", {
          organization: {$exists: true, $ne: null}
        }),
        Compliance.distinct("organization", {
          organization: {$exists: true, $ne: null}
        }),
        Audit.distinct("organization", {
          organization: {$exists: true, $ne: null}
        })
      ]);

    const organizationIds = [
      ...new Set(
        [
          ...riskOrganizations,
          ...complianceOrganizations,
          ...auditOrganizations
        ]
          .filter(Boolean)
          .map((id) => String(id))
      )
    ];

    for (const organizationId of organizationIds) {
      try {
        const report = await getOrganizationReportData(organizationId);

        const snapshot = {
          organizationId,
          generatedAt: new Date().toISOString(),
          report
        };

        await redis.set(
          `scheduled:report:${organizationId}`,
          JSON.stringify(snapshot),
          "EX",
          REPORT_TTL
        );

        console.log(
          `Report generated successfully: ${organizationId}`
        );
      } catch (error) {
        console.error(
          `Report generation failed for organization ${organizationId}:`,
          error
        );
      }
    }

    console.log(
      `Report generation job completed. Organizations: ${organizationIds.length}`
    );
  } catch (error) {
    console.error("Report generation job failed:", error);
  }
};