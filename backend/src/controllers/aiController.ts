
import type {Request, Response} from "express";
import {generateAIResponse} from "../services/aiService.js";
import Risk from "../models/Risk.js";
import Compliance from "../models/Compliance.js";
import Audit from "../models/Audit.js";
import AuditFinding from "../models/AuditFinding.js";
import { predictRiskWithPython } from "../services/pythonAIService.js";
import { analyzeTextWithPython } from "../services/pythonAIService.js";

export const scoreRiskWithML = async (req: Request, res: Response) => {
  try {
    const prediction = await predictRiskWithPython(req.body);

    return res.status(200).json({
      success: true,
      message: "Risk prediction generated successfully",
      prediction
    });
  } catch (error) {
    console.error("Python risk prediction error:", error);

    return res.status(502).json({
      success: false,
      message: "Risk prediction service is currently unavailable"
    });
  }
};
export const analyzeTextWithNLP = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await analyzeTextWithPython(req.body.text);

    return res.status(200).json({
      success: true,
      message: "NLP analysis completed successfully",
      ...result
    });
  } catch (error) {
    console.error("Python NLP analysis error:", error);

    return res.status(502).json({
      success: false,
      message: "NLP analysis service is currently unavailable"
    });
  }
};

export const analyzeRisks = async(req: Request,res: Response) =>{
  try{ const organizationId = String(req.params.organizationId);
 const risks = await Risk.find({ organization: organizationId
})
.select("title description category likelihood impact severity status")
.limit(30)
.lean();
    if (!risks.length) {return res.status(404).json({success: false,message: "No risk records found for this organization"});
    }

    const prompt = `Analyze the following organization's risk records.
Provide:
1. Major risk patterns
2. High-priority risks
3. Potential business impact
4. Practical mitigation recommendations
Risk records:
${JSON.stringify(risks, null, 2)}
Return the response in clear, structured sections.
`;
  const analysis = await generateAIResponse(prompt,
  "Act as an enterprise risk analyst. Use only supplied data. Never invent facts."
);

    return res.status(200).json({success: true,message: "Risk analysis generated successfully",analysis});
  }catch (error) { console.error("ai risk analysis error:", error);

    return res.status(500).json({success: false,message: "Unable to generate risk analysis"});
  }
};

export const analyzeCompliance =async (req:Request, res:Response) => {try {
    const organizationId = String(req.params.organizationId);

    const complianceRecords = await Compliance.find({ organization: organizationId
    }).select("title framework category description control status dueDate");

    if (!complianceRecords.length) {  return res.status(404).json({success: false,message: "No compliance records found for this organization"});}

    const prompt = `Analyze the following compliance records.

Identify:
1. Non-compliant controls
2. Partially compliant areas
3. Compliance gaps
4. Potential regulatory risks
5. Practical corrective recommendations
Compliance records:
${JSON.stringify(complianceRecords, null, 2)}

Use only the provided records. Do not assume that missing information means non-compliance.
`;

    const analysis = await generateAIResponse( prompt,"You are an enterprise compliance analyst specializing in ISO 27001, GDPR, DPDP and SOC 2. Provide evidence-based analysis and practical recommendations. Do not invent compliance status or regulatory requirements.");

    return res.status(200).json({success: true,message: "Compliance analysis generated successfully", analysis});
  } catch (error) {
    console.error("AI compliance analysis error:", error);

    return res.status(500).json({ success: false,
        message: "Unable to generate compliance analysis"

    });
  }
};

export const analyzeAuditInsights = async (req:Request,res: Response) => {
  try {
    const organizationId = String(req.params.organizationId); 
    const audits = await Audit.find({organization: organizationId}).select("title framework scope auditor status startDate endDate");

    if (!audits.length) {
      return res.status(404).json({success: false, message: "No audit records found for this organization"});
    }

    const auditIds= audits.map((audit) => audit._id);
    const findings= await AuditFinding.find({
      audit: {$in: auditIds}
    }).select("audit title description severity correctiveAction assignedTo dueDate status");

    const prompt = ` Analyze the following organization's audit records and findings.

Provide:

  1. Overall audit observations
2. Critical and high-severity findings
  3. Repeated issues and risk patterns
4. Overdue or unresolved corrective actions, based on the supplied dates
5. Practical recommendations for improving audit outcomes

Audits:${JSON.stringify(audits, null, 2)}
Audit Findings:${JSON.stringify(findings, null, 2)}

Use only the supplied records. Do not invent findings, dates, or audit outcomes.
Clearly distinguish observations from recommendations.`;

    const analysis = await generateAIResponse(prompt,"You are an enterprise internal audit analyst. Provide evidence-based audit insights and actionable recommendations. Never invent audit evidence or claim that an issue is resolved without supporting data.");

    return res.status(200).json({success: true,message: "Audit insights generated successfully",analysis});
  } catch (error){console.error("AI audit insights error:", error);
    return res.status(500).json({success: false,message: "Unable to generate audit insights"});
  }
};

export const generateRecommendations = async (req:Request,res:Response
) =>{ try {
    const organizationId = String(req.params.organizationId);

    const [risks, complianceRecords, audits] = await Promise.all([
      Risk.find({ organization: organizationId })
        .select("title description severity status likelihood impact"),

      Compliance.find({ organization: organizationId })
        .select("title framework category status dueDate"),

      Audit.find({ organization: organizationId })
        .select("title framework status startDate endDate")
    ]);

    const auditIds = audits.map((audit) => audit._id);

    const findings = await AuditFinding.find({
      audit: { $in: auditIds }
    }).select("title description severity correctiveAction status dueDate");

    if ( !risks.length &&!complianceRecords.length && !audits.length
    ) {
      return res.status(404).json({success: false, message: "No organizational records available for recommendations"});
    }

    const prompt = `Analyze the organization's current risk, compliance and audit data.
Generate practical recommendations covering:
1. Risk mitigation priorities
2. Compliance improvement actions
3. Audit finding resolution
4. Operational improvements
5. Recommended next steps

Existing Risk Records:${JSON.stringify(risks, null, 2)}
Compliance Records:${JSON.stringify(complianceRecords, null, 2)}

Audit Records:${JSON.stringify(audits, null, 2)}

Audit Findings:
${JSON.stringify(findings, null, 2)}

For each recommendation provide:
- Area
- Identified issue
- Recommended action
- Priority (High, Medium or Low)
- Reason

Use only the supplied information. Clearly identify any assumptions.
Do not modify database records or invent organizational facts.`;

    const recommendations = await generateAIResponse(
      prompt,
      "You are an enterprise risk and compliance advisor. Provide practical, evidence-based recommendations. Distinguish recorded facts from suggestions. Never claim that an action has been completed."
    );

    return res.status(200).json({success: true,message: "ai recommendations generated successfully",recommendations});
  } catch (error) { console.error("AI recommendations error:", error);

    return res.status(500).json ({
        success: false, 

      message: "Unable to generate recommendations"

    });
  }
};

export const chatWithAI = async (req: Request, res: Response) => {
  try {
    const organizationId = String(req.params.organizationId);
    const {message} = req.body;

    if (!message ||typeof message!== "string" ||!message.trim()) {
      return res.status(400).json({success: false,
        message: "Please provide a valid message"
      });
    }
console.log("AI CHAT: fetching organization data", organizationId);
    const [risks, complianceRecords, audits] = await Promise.all([
      Risk.find({ organization: organizationId })
        .select("title description severity status"),

      Compliance.find({ organization: organizationId })
        .select("title framework category status"),

      Audit.find({ organization: organizationId })
        .select("title framework status")
    ]);
    console.log("AI CHAT: organization data fetched");


  console.log("Risks:", risks.length);
console.log("Compliance:", complianceRecords.length);
console.log("Audits:", audits.length);

    const auditIds = audits.map((audit) => audit._id);

    const findings = await AuditFinding.find({
      audit: { $in: auditIds }
    }).select("title description severity status correctiveAction");

    const context = {risks,complianceRecords,audits,findings};
console.log("AI CHAT: sending prompt to Gemini");
    const answer = await generateAIResponse(
      `
Organization data:
${JSON.stringify(context, null, 2)}

User question:
${message}

Answer the user's question using the organization data above.
If the information is unavailable, clearly say so.
Do not invent records, scores or organizational facts.
`,
      "You are an enterprise Risk and Compliance AI assistant. Answer clearly and professionally. Use only the supplied organizational data for organization-specific claims. Your recommendations are advisory and must not modify records."
    );
    console.log("AI CHAT: Gemini response received");

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully",
      answer
    });
  } catch (error) {
    console.error("AI chat error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate AI response"
    });
  }
};
