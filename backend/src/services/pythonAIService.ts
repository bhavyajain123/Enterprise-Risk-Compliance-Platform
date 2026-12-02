
import env from "../config/environment.js";

interface RiskPredictionInput {
  likelihood: number;
  impact: number;
  control_effectiveness?: number;
  exposure_days?: number;
  financial_exposure?: number;
  incident_count?: number;
}

export const predictRiskWithPython = async (
  input: RiskPredictionInput
) => {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    env.aiServiceTimeout
  );
  

  try {
    
    const response = await fetch(
      `${env.aiServiceUrl}/api/v1/risk/score`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(input),
        signal: controller.signal
      }
    );
console.log("Python AI response:", response.status);
    if (!response.ok) {
      throw new Error(
        `AI service returned status ${response.status}`
      );
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
};
export const analyzeTextWithPython = async (text: string) => {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    env.aiServiceTimeout
  );

  try {
    const response = await fetch(
      `${env.aiServiceUrl}/api/v1/nlp/analyze`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text }),
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `NLP service returned status ${response.status}`
      );
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
};
import fs from "fs/promises";
import path from "path";

const callPython = async (
  endpoint: string,
  options: RequestInit
) => {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    env.aiServiceTimeout
  );

  try {
    const response = await fetch(
      `${env.aiServiceUrl}/api/v1${endpoint}`,
      {
        ...options,
        headers: {
          "X-Internal-API-Key": env.aiServiceApiKey,
          ...options.headers
        },
        signal: controller.signal
      }
    );

    if (!response.ok) {
      const message = await response.text();
      throw new Error(
        `Python AI service ${response.status}: ${message}`
      );
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
};

export const indexDocumentWithPython = async (
  filePath: string,
  originalName: string,
  organizationId: string,
  documentId: string
) => {
  const file = await fs.readFile(filePath);

  const form = new FormData();

  form.append(
    "file",
    new Blob([file]),
    path.basename(originalName)
  );
  form.append("organization_id", organizationId);
  form.append("document_id", documentId);

  return callPython("/knowledge/ingest", {
    method: "POST",
    body: form
  });
};

export const queryKnowledgeBaseWithPython = async (
  organizationId: string,
  question: string,
  topK = 5
) => {
  return callPython("/knowledge/query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      organization_id: organizationId,
      question,
      topK,
      includeSources: true
    })
  });
};

export const deleteIndexedDocumentWithPython = async (
  organizationId: string,
  documentId: string
) => {
  return callPython(
    `/knowledge/documents/${encodeURIComponent(documentId)}?organization_id=${encodeURIComponent(organizationId)}`,
    { method: "DELETE" }
  );
};