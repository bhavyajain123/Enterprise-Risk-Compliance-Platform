import redis from "../config/redis.js";
const DOCUMENT_QUEUE = "queue:document-analysis";
const DOCUMENT_FAILED_QUEUE = "queue:document-analysis:failed";

const MAX_ATTEMPTS = 3;

interface DocumentAnalysisTask {documentId: string;attempts: number;queuedAt: string;}
export type DocumentAnalysisProcessor = (documentId: string) => Promise<void>;

const delay = (ms: number) =>new Promise((resolve) => setTimeout(resolve, ms));


export const enqueueDocumentAnalysis = async(documentId: string
): Promise<void> => {
  if (!documentId?.trim()) {
    throw new Error("Document ID is required");
  }

  const task: DocumentAnalysisTask = {documentId,attempts: 0,queuedAt: new Date().toISOString()};
  await redis.lpush(DOCUMENT_QUEUE, JSON.stringify(task));

  console.log(`Document analysis queued: ${documentId}`);
};


export const startDocumentAnalysisWorker = (
  processDocument: DocumentAnalysisProcessor
): (() => Promise<void>) => {
  const workerRedis = redis.duplicate();
  let stopping = false;

  const runWorker = async (): Promise<void> => {
    console.log("Document analysis worker started");

    while (!stopping) {
      try {
        const result = await workerRedis.brpop(DOCUMENT_QUEUE, 5);

        if (!result) continue;

        const rawTask = result[1];

        let task: DocumentAnalysisTask;

        try {
          task = JSON.parse(rawTask) as DocumentAnalysisTask;

          if (!task.documentId) {
            throw new Error("Invalid document task");
          }
        } catch (error) {
          await workerRedis.lpush(
            DOCUMENT_FAILED_QUEUE,
            JSON.stringify({
              rawTask,
              reason: "Invalid task format",
              failedAt: new Date().toISOString()
            })
          );

          continue;
        }

        try {
          await processDocument(task.documentId);

          console.log(
            `Document analysis completed: ${task.documentId}`
          );
        } catch (error) {
          const nextAttempt = task.attempts + 1;

          console.error(
            `Document analysis failed (${nextAttempt}/${MAX_ATTEMPTS}):`,
            task.documentId,
            error
          );

          if (nextAttempt < MAX_ATTEMPTS) {
            await delay(nextAttempt * 3000);

            await workerRedis.lpush(
              DOCUMENT_QUEUE,
              JSON.stringify({
                ...task,
                attempts: nextAttempt
              })
            );
          } else {
            await workerRedis.lpush(
              DOCUMENT_FAILED_QUEUE,
              JSON.stringify({
                ...task,
                attempts: nextAttempt,
                failedAt: new Date().toISOString()
              })
            );

            console.error(
              `Document moved to failed queue: ${task.documentId}`
            );
          }
        }
      } catch (error) {
        if (!stopping) {
          console.error("Document worker error:", error);
          await delay(2000);
        }
      }
    }

    console.log("Document analysis worker stopped");
  };

  void runWorker();

  return async () => {
    stopping = true;

    try {
      await workerRedis.quit();
    } catch {
      workerRedis.disconnect();
    }
  };
};