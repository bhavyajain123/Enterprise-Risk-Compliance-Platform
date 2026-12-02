import Risk from "../models/Risk.js";
import redis from "../config/redis.js";
import {notifyOrganizationAdmins} from "../services/notificationService.js";

export const runRiskMonitoringJob = async (): Promise<void> => {
  try {const risks = await Risk.find({
      severity: { $in: ["high", "critical"] },
      status: { $in: ["open", "in-progress"] },
      organization: { $exists: true, $ne: null }
    }).select("organization title severity status")
      .lean();

    const groupedRisks = new Map<
string,
      Array<{ title: string; severity: string }>
    >();

    for (const risk of risks) {
      const organizationId = String(risk.organization);
      if (!organizationId || organizationId === "undefined") continue;
      const existing = groupedRisks.get(organizationId) ?? [];

      existing.push({title: risk.title,severity: risk.severity});

      groupedRisks.set(organizationId, existing);
    }
    const currentHour = new Date()
      .toISOString()
      .slice(0, 13)
      .replace("T", "-");

    for (const [organizationId, organizationRisks] of groupedRisks) {
      const cacheKey =
        `job:risk-monitoring:${organizationId}:${currentHour}`;

      const claimed = await redis.set(
        cacheKey,
        "1",
        "EX",
        60 * 60,
        "NX"
      );

      if (claimed !== "OK") continue;

      const criticalCount = organizationRisks.filter(
        (risk) => risk.severity === "critical"
      ).length;

      const highCount = organizationRisks.filter(
        (risk) => risk.severity === "high"
      ).length;

      const riskTitles = organizationRisks
        .slice(0, 5)
        .map((risk) => risk.title)
        .join(", ");

      try {
        await notifyOrganizationAdmins(organizationId, {
          type: "RISK",
          title: "Risk Monitoring Alert",
          message:
            `${criticalCount} critical and ${highCount} high risks need attention. ` +
            `Risks: ${riskTitles}`
        });

        console.log(
          `Risk monitoring notification sent: ${organizationId}`
        );
      } catch (error) {
        
        await redis.del(cacheKey);
        throw error;
      }
    }

    console.log(
      `Risk monitoring completed. Active high/critical risks: ${risks.length}`
    );
  } catch (error) {
    console.error("Risk monitoring job failed:", error);
  }
};