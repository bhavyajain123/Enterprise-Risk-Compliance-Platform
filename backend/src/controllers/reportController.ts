
import {Request, Response} from "express";
import PDFDocument from "pdfkit";
import User from "../models/User.js";
import{getRiskReport,
  getComplianceReport,
  getAuditReport,
  getFindingReport,
  getAssessmentReport,
  getOrganizationReportData,
  type ReportDateRange
} from "../services/reportService.js";

type CsvColumn ={label: string;key: string; };
const getReportDateRange =(
  req: Request
):{range?: ReportDateRange; error?: string } =>{const fromValue = req.query.from;const toValue = req.query.to;

  if (
    (fromValue !== undefined && typeof fromValue !== "string") ||
    (toValue !== undefined && typeof toValue !== "string")
  ) {return { error: "Dates must be single YYYY-MM-DD values" };
  }

  const parseDate = (value: string): Date | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return null;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      return null;
    }

    return date;
  };

  const from = fromValue ? parseDate(fromValue) : undefined;
  const to = toValue ? parseDate(toValue) : undefined;

  if (fromValue && !from) {
    return { error: "Invalid from date. Use YYYY-MM-DD format." };
  }

  if (toValue && !to) {
    return { error: "Invalid to date. Use YYYY-MM-DD format." };
  }

  if (from && to && from > to) {
    return { error: "From date cannot be after to date." };
  }

  return {
  range: {
    ...(from ? { from } : {}),
    ...(to ? { to } : {})
  }
};
};




const createCsv = (rows: unknown[],
   columns: CsvColumn[]
):string =>{
  const escapeCsv = (value: unknown): string =>{
    let text = "";

    if (value instanceof Date) {
      text = value.toISOString();
    }else if (value && typeof value === "object") {
      text = JSON.stringify(value);
    } else {
      text = String(value ?? "");
    }

    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const header = columns
    .map((column) => escapeCsv(column.label))
    .join(",");

  const data = rows.map((row) => {
    const record = row as Record<string, unknown>;

    return columns
      .map((column) => {
        const value = column.key.split(".").reduce<unknown>(
          (current, key) => {
            if (current && typeof current === "object") {
              return (current as Record<string, unknown>)[key];
            }
            return undefined;
          },
          record
        );

        return escapeCsv(value);
      })
      .join(",");
  });

  return [header, ...data].join("\r\n");
};

const exportCsv = (
  res: Response,
  rows: unknown[],
  columns: CsvColumn[],
  filename: string
) => {
  const csv = "\uFEFF" + createCsv(rows, columns);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}.csv"`
  );

  return res.status(200).send(csv);
};

export const exportRiskReport = async (req: Request, res: Response) => {
  try {
    const dateRange = getReportDateRange(req);

    if (dateRange.error) {
      return res.status(400).json({
        success: false,
        message: dateRange.error
      });
    }

    const rows = await getRiskReport(
      res.locals.organizationId,
      dateRange.range
    );

    return exportCsv(res, rows, [
      { label: "Title", key: "title" },
      { label: "Description", key: "description" },
      { label: "Category", key: "category" },
      { label: "Likelihood", key: "likelihood" },
      { label: "Impact", key: "impact" },
      { label: "Risk Score", key: "riskScore" },
      { label: "Severity", key: "severity" },
      { label: "Status", key: "status" },
      { label: "Created At", key: "createdAt" }
    ], "risk-report");
  } catch (error) {
    console.error("Risk CSV export error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to export risk report"
    });
  }
};

export const exportComplianceReport = async (req: Request, res: Response) => {
  try {

    const dateRange = getReportDateRange(req);

if (dateRange.error) {
  return res.status(400).json({
    success: false,
    message: dateRange.error
  });
}
   const rows = await getComplianceReport(
  res.locals.organizationId,
  dateRange.range
);

    return exportCsv(res, rows, [
      { label: "Title", key: "title" },
      { label: "Framework", key: "framework" },
      { label: "Category", key: "category" },
      { label: "Description", key: "description" },
      { label: "Control", key: "control" },
      { label: "Status", key: "status" },
      { label: "Due Date", key: "dueDate" },
      { label: "Created At", key: "createdAt" }
    ], "compliance-report");
  } catch (error) {
    console.error("Compliance CSV export error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to export compliance report"
    });
  }
};

export const exportAuditReport = async (req: Request, res: Response) => {
  try {
    const dateRange = getReportDateRange(req);

if (dateRange.error) {
  return res.status(400).json({
    success: false,
    message: dateRange.error
  });
}
   const rows = await getAuditReport(
  res.locals.organizationId,
  dateRange.range
);

    return exportCsv(res, rows, [
      { label: "Title", key: "title" },
      { label: "Framework", key: "framework" },
      { label: "Scope", key: "scope" },
      { label: "Auditor", key: "auditor" },
      { label: "Start Date", key: "startDate" },
      { label: "End Date", key: "endDate" },
      { label: "Findings", key: "findings" },
      { label: "Status", key: "status" },
      { label: "Created At", key: "createdAt" }
    ], "audit-report");
  } catch (error) {
    console.error("Audit CSV export error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to export audit report"
    });
  }
};

export const exportFindingReport = async (req: Request, res: Response) => {
  try {
    const dateRange = getReportDateRange(req);

if (dateRange.error) {
  return res.status(400).json({
    success: false,
    message: dateRange.error
  });
}
    const rows = await getFindingReport(
  res.locals.organizationId,
  dateRange.range
);

    return exportCsv(res, rows, [
      { label: "Audit Title", key: "audit.title" },
      { label: "Framework", key: "audit.framework" },
      { label: "Finding Title", key: "title" },
      { label: "Description", key: "description" },
      { label: "Severity", key: "severity" },
      { label: "Evidence", key: "evidence" },
      { label: "Corrective Action", key: "correctiveAction" },
      { label: "Assigned To", key: "assignedTo" },
      { label: "Due Date", key: "dueDate" },
      { label: "Status", key: "status" },
      { label: "Created At", key: "createdAt" }
    ], "audit-findings-report");
  } catch (error) {
    console.error("Finding CSV export error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to export findings report"
    });
  }
};

export const exportAssessmentReport = async (req: Request, res: Response) => {
  try {
    const dateRange = getReportDateRange(req);

if (dateRange.error) {
  return res.status(400).json({
    success: false,
    message: dateRange.error
  });
}
    const rows = await getAssessmentReport(
  res.locals.organizationId,
  dateRange.range
);
    return exportCsv(res, rows, [
      { label: "Framework", key: "framework.name" },
      { label: "Framework Code", key: "framework.code" },
      { label: "Control ID", key: "controlSnapshot.controlId" },
      { label: "Control Title", key: "controlSnapshot.title" },
      { label: "Category", key: "controlSnapshot.category" },
      { label: "Status", key: "status" },
      { label: "Assessment Date", key: "assessmentDate" },
      { label: "Due Date", key: "dueDate" },
      { label: "Remarks", key: "remarks" },
      { label: "Recommendations", key: "recommendations" },
      { label: "Assessed By", key: "assessedBy.name" },
      { label: "Assessor Email", key: "assessedBy.email" }
    ], "assessment-report");
  } catch (error) {
    console.error("Assessment CSV export error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to export assessment report"
    });
  }
};


export const exportPdfReport = async (
  req: Request,
  res: Response
) => {
  try {
const dateRange = getReportDateRange(req);

if (dateRange.error) {
  return res.status(400).json({
    success: false,
    message: dateRange.error
  });
}

const report = await getOrganizationReportData(
  res.locals.organizationId,
  dateRange.range
);

    const user = await User.findById(res.locals.userId)
      .select("name")
      .lean();

    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 55, bottom: 55, left: 45, right: 45 },
      bufferPages: true
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="enterprise-risk-compliance-report.pdf"'
    );

    doc.pipe(res);

    const pageWidth = 505;
    const navy = "#1E3A5F";
    const blue = "#315B91";
    const grey = "#64748B";
    const light = "#F1F5F9";

    const formatDate = (value: unknown): string => {
      if (!value) return "-";

      const date = new Date(value as string | number | Date);

      if (Number.isNaN(date.getTime())) return String(value);

      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    };

    const formatValue = (value: unknown): string => {
      if (value === null || value === undefined || value === "") {
        return "-";
      }

      if (value instanceof Date) return formatDate(value);

      if (typeof value === "object") {
        return JSON.stringify(value);
      }

      return String(value);
    };

    const checkSpace = (height = 60) => {
      if (doc.y + height > 745) {
        doc.addPage();
      }
    };

    const sectionHeading = (title: string) => {
      checkSpace(55);

      doc.moveDown(0.4);
doc.font("Helvetica-Bold")
  .fontSize(15)
  .fillColor(navy)
  .text(title, 45, doc.y, {
    align: "left",
    width: 505
  });

      doc.moveDown(0.3);

      const y = doc.y;
      doc.moveTo(45, y)
        .lineTo(550, y)
        .strokeColor("#CBD5E1")
        .lineWidth(1)
        .stroke();

      doc.moveDown(0.4);
    };

    const summaryCards = [
      { label: "Total Risks", value: report.summary.totalRisks },
      { label: "Compliance Records", value: report.summary.totalCompliance },
      { label: "Total Audits", value: report.summary.totalAudits },
      { label: "Audit Findings", value: report.summary.totalFindings }
    ];

    
    doc.rect(0, 0, 595, 125).fill(navy);

    doc.font("Helvetica-Bold")
      .fontSize(22)
      .fillColor("#FFFFFF")
      .text("ENTERPRISE RISK &", 45, 32);

    doc.text("COMPLIANCE REPORT", 45, 60);

    doc.font("Helvetica")
      .fontSize(9)
      .fillColor("#DCE6F2")
      .text("ORGANIZATION RISK AND GOVERNANCE SUMMARY", 45, 94);

    doc.y = 150;

    doc.font("Helvetica-Bold")
      .fontSize(17)
      .fillColor(navy)
      .text(report.organization.name);

    doc.moveDown(0.4);

    doc.font("Helvetica")
      .fontSize(9)
      .fillColor(grey)
      .text(`Generated On: ${formatDate(report.generatedAt)}`);

    doc.text(`Generated By: ${user?.name || "Authorized User"}`);

    doc.moveDown(1.2);

    
    sectionHeading("Executive Summary");

    const cardWidth = 240;
    const cardHeight = 65;


const cardsStartY = doc.y;

summaryCards.forEach((card, index) => {
  const column = index % 2;
  const row = Math.floor(index / 2);

  const x = 45 + column * 265;
  const y = cardsStartY + row * 78;

  doc.roundedRect(x, y, cardWidth, cardHeight, 6)
    .fill(light);

  doc.font("Helvetica-Bold")
    .fontSize(21)
    .fillColor(blue)
    .text(String(card.value), x + 14, y + 10);

  doc.font("Helvetica")
    .fontSize(9)
    .fillColor(grey)
    .text(card.label, x + 14, y + 40);
});

doc.y = cardsStartY + 2 * 78 + 15;


   

const addRecords = (
  title: string,
  rows: Record<string, unknown>[],
  fields: { label: string; key: string }[]
) => {
  if (rows.length > 0 && doc.y + 180 > 745) {
    doc.addPage();
  }

  sectionHeading(title);


      if (rows.length === 0) {
        doc.font("Helvetica")
          .fontSize(10)
          .fillColor(grey)
          .text("No records available for this section.");

        doc.moveDown();
        return;
      }

      rows.forEach((record, index) => {
        checkSpace(90);

        const startY = doc.y;

        doc.roundedRect(45, startY, pageWidth, 25, 4)
          .fill(light);

        doc.font("Helvetica-Bold")
          .fontSize(10)
          .fillColor(navy)
          .text(`Record ${index + 1}`, 55, startY + 7);

        doc.y = startY + 33;

        fields.forEach((field) => {
          const value = formatValue(record[field.key]);

          checkSpace(25);

          doc.font("Helvetica-Bold")
            .fontSize(9)
            .fillColor("#334155")
            .text(`${field.label}: `, 55, doc.y, {
              continued: true
            });

          doc.font("Helvetica")
            .fillColor("#475569")
            .text(value, {
              width: 470
            });

          doc.moveDown(0.2);
        });

        doc.moveDown(0.2);
      });
    };

    addRecords(
      "Risk Analysis",
      report.risks as unknown as Record<string, unknown>[],
      [
        { label: "Title", key: "title" },
        { label: "Category", key: "category" },
        { label: "Risk Score", key: "riskScore" },
        { label: "Severity", key: "severity" },
        { label: "Status", key: "status" }
      ]
    );

    addRecords(
      "Compliance Overview",
      report.compliance as unknown as Record<string, unknown>[],
      [
        { label: "Title", key: "title" },
        { label: "Framework", key: "framework" },
        { label: "Category", key: "category" },
        { label: "Status", key: "status" },
        { label: "Due Date", key: "dueDate" }
      ]
    );

    addRecords(
      "Audit Summary",
      report.audits as unknown as Record<string, unknown>[],
      [
        { label: "Title", key: "title" },
        { label: "Framework", key: "framework" },
        { label: "Auditor", key: "auditor" },
        { label: "Start Date", key: "startDate" },
        { label: "End Date", key: "endDate" },
        { label: "Status", key: "status" }
      ]
    );

    addRecords(
      "Audit Findings",
      report.findings.map((item: any) => ({
        auditTitle: item.audit?.title,
        framework: item.audit?.framework,
        title: item.title,
        severity: item.severity,
        status: item.status,
        correctiveAction: item.correctiveAction,
        assignedTo: item.assignedTo,
        dueDate: item.dueDate
      })),
      [
        { label: "Audit", key: "auditTitle" },
        { label: "Framework", key: "framework" },
        { label: "Finding", key: "title" },
        { label: "Severity", key: "severity" },
        { label: "Status", key: "status" },
        { label: "Corrective Action", key: "correctiveAction" },
        { label: "Assigned To", key: "assignedTo" },
        { label: "Due Date", key: "dueDate" }
      ]
    );

    addRecords(
      "Compliance Assessments",
      report.assessments.map((item: any) => ({
        framework: item.framework?.name,
        controlId: item.controlSnapshot?.controlId,
        controlTitle: item.controlSnapshot?.title,
        status: item.status,
        assessmentDate: item.assessmentDate,
        dueDate: item.dueDate,
        remarks: item.remarks
      })),
      [
        { label: "Framework", key: "framework" },
        { label: "Control ID", key: "controlId" },
        { label: "Control Title", key: "controlTitle" },
        { label: "Status", key: "status" },
        { label: "Assessment Date", key: "assessmentDate" },
        { label: "Due Date", key: "dueDate" },
        { label: "Remarks", key: "remarks" }
      ]
    );


    const pageRange = doc.bufferedPageRange();

    for (
      let i = pageRange.start;
      i < pageRange.start + pageRange.count;
      i++
    ) {
      doc.switchToPage(i);

      doc.moveTo(45, 775)
        .lineTo(550, 775)
        .strokeColor("#CBD5E1")
        .stroke();

      doc.font("Helvetica")
        .fontSize(8)
        .fillColor(grey)
        .text(
          "CONFIDENTIAL | Enterprise Risk & Compliance Platform",
          45,
          785,
          { width: 350 }
        );

      doc.text(
        `Page ${i + 1} of ${pageRange.count}`,
        430,
        785,
        { width: 120, align: "right" }
      );
    }

    doc.end();
  } catch (error) {
    console.error("PDF export error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to export PDF report"
      });
    }

    res.destroy(error as Error);
  }
};

