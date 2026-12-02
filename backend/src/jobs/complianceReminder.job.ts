import Compliance from "../models/Compliance.js";
import redis from "../config/redis.js";
import { notifyOrganizationAdmins } from "../services/notificationService.js";

export const runComplianceReminderJob = async (): Promise<void> => {
  try {
const now = new Date();
    const reminderWindow = new Date(now);
    reminderWindow.setDate(reminderWindow.getDate() + 7);

    const records = await Compliance.find({
      dueDate: {$exists: true,$ne: null,$lte: reminderWindow},
      status: {$in: [
          "non-compliant",
          "partially-compliant",
          "not-assessed"
        ]
      },
      organization:{$exists: true,$ne: null}
    })

      .select("organization title dueDate status")
      .lean();
    const groupedRecords = new Map<
string,
      Array<{
        title: string;
        dueDate: Date;
        status: string;
      }>
    >();

    for (const record of records){
      const organizationId = String(record.organization);
      if (!organizationId || organizationId === "undefined") continue;
      if (!record.dueDate) continue;

      const existing = groupedRecords.get(organizationId) ??[];
      existing.push({title: record.title,dueDate: record.dueDate,status: record.status});
      groupedRecords.set(organizationId, existing);
    }

    const today =now.toISOString().slice(0, 10);

    for (const [organizationId, items] of groupedRecords) {
      const cacheKey =`job:compliance-reminder:${organizationId}:${today}`;

      const claimed = await redis.set(cacheKey, "1", "EX",48 * 60 * 60,"NX");

      if (claimed !== "OK") continue;
      const overdue = items.filter(
        (item) => new Date(item.dueDate)<now
      );

      const upcoming = items.filter(
        (item) => new Date(item.dueDate) >= now
      );

      const itemNames = items
        .slice(0, 5)
        .map((item) => item.title)
        .join(", ");

      try {
        await notifyOrganizationAdmins(organizationId, {type: "COMPLIANCE",
          title: "Compliance Deadline Reminder",
          message:
            `${overdue.length} overdue and ${upcoming.length} upcoming ` +
            `compliance records need attention. Records: ${itemNames}`
        });
        console.log(
          `Compliance reminder sent: ${organizationId}`
        );
      } catch (error) {
        await redis.del(cacheKey);
        throw error;
      }
    }

    console.log(
      `Compliance reminder job completed. Records found: ${records.length}`
    );
  } catch (error) {
    console.error("Compliance reminder job failed:", error);
  }
};