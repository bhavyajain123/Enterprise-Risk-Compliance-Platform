import { runRiskMonitoringJob } from "./riskMonitoring.job.js";
import { runComplianceReminderJob } from "./complianceReminder.job.js";
import { runReportGenerationJob } from "./reportGeneration.job.js";
import { startDocumentAnalysisWorker, type DocumentAnalysisProcessor } from "./documentAnalysis.job.js";

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

let started = false;

const timers: ReturnType<typeof setInterval>[] = [];

let stopDocumentWorker: (() => Promise<void>) | null = null;

const runSafely = (
  name: string,
  job: () => Promise<void>
): void => {
  void job().catch((error) => {
    console.error(`${name} execution error:`, error);
  });
};

export const startBackgroundJobs = (options?: {
  documentAnalysisProcessor?: DocumentAnalysisProcessor;
}): void => {
  if (started) {
    console.log("Background jobs are already running");
    return;
  }

  started = true;

  console.log("Starting background jobs...");


  runSafely("Risk monitoring", runRiskMonitoringJob);
  runSafely("Compliance reminders", runComplianceReminderJob);
  runSafely("Report generation", runReportGenerationJob);

 
  timers.push(
    setInterval(() => {
      runSafely("Risk monitoring", runRiskMonitoringJob);
    }, ONE_HOUR)
  );

  timers.push(
    setInterval(() => {
      runSafely("Compliance reminders", runComplianceReminderJob);
    }, ONE_DAY)
  );

  timers.push(
    setInterval(() => {
      runSafely("Report generation", runReportGenerationJob);
    }, ONE_DAY)
  );

 
  if (options?.documentAnalysisProcessor) {
    stopDocumentWorker = startDocumentAnalysisWorker(
      options.documentAnalysisProcessor
    );
  } else {
    console.warn(
      "Document analysis worker not started: processor is not connected yet"
    );
  }

  console.log("Background jobs started successfully");
};

export const stopBackgroundJobs = async (): Promise<void> => {
  timers.forEach((timer) => clearInterval(timer));
  timers.length = 0;

  if (stopDocumentWorker) {
    await stopDocumentWorker();
    stopDocumentWorker = null;
  }

  started = false;

  console.log("Background jobs stopped");
};