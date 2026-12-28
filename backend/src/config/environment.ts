import "dotenv/config";
import {z} from "zod";

const environmentSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
AI_SERVICE_URL: z.string().url().default("http://127.0.0.1:8001"),
AI_SERVICE_TIMEOUT: z.coerce.number().int().positive().default(30000),
AI_SERVICE_API_KEY: z.string().min(32, "AI_SERVICE_API_KEY must be at least 32 characters"),

  CORS_ORIGIN: z
    .string()
    .default("http://localhost:5173")
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const errors = result.error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message
  }));

  throw new Error(
    `Environment configuration failed: ${JSON.stringify(errors)}`
  );
}

const env = {
  port: result.data.PORT,
  mongoUri: result.data.MONGO_URI,
  jwtSecret: result.data.JWT_SECRET,
  geminiApiKey: result.data.GEMINI_API_KEY,
  geminiModel: result.data.GEMINI_MODEL,
  aiServiceUrl: result.data.AI_SERVICE_URL,
  aiServiceTimeout: result.data.AI_SERVICE_TIMEOUT,
  aiServiceApiKey: result.data.AI_SERVICE_API_KEY,
  corsOrigins: result.data.CORS_ORIGIN
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)
};

export default env;