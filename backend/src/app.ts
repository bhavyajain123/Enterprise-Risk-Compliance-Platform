
import express from "express";
import helmet from "helmet";
import { apiLimiter, authLimiter } from "./middleware/rateLimitMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import riskRoutes from "./routes/riskRoutes.js";
import complianceRoutes from "./routes/complianceRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import auditFindingRoutes from "./routes/auditFindingRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";
import auditLogRoutes from "./routes/auditLogRoutes.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import complianceFrameworkRoutes from "./routes/complianceFrameworkRoutes.js";
import complianceControlRoutes from "./routes/complianceControlRoutes.js";
import complianceAssessmentRoutes from "./routes/complianceAssessmentRoutes.js";
import corsMiddleware from "./config/cors.js";
import { requestLogger } from "./middleware/requestLogger.js";
import fraudRoutes from "./routes/fraud.routes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";

const app = express();
// Render sits behind a proxy. Without this, all visitors share one rate limit.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());
app.use(corsMiddleware);
app.use(requestLogger);



app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", apiLimiter);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Risk and Compliance API is running"
  });
});


app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/organizations", organizationRoutes);
app.use("/api", riskRoutes);
app.use("/api", complianceRoutes);
app.use("/api/compliance/frameworks", complianceFrameworkRoutes);
app.use("/api/compliance/controls", complianceControlRoutes);
app.use("/api/compliance/assessments", complianceAssessmentRoutes);
app.use("/api", auditRoutes);
app.use("/api", auditFindingRoutes);
app.use("/api", dashboardRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/users", userRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/fraud", fraudRoutes);
app.use("/api", notificationRoutes);
app.use("/api", aiRoutes);
app.use("/api", reportRoutes);
app.use("/api", incidentRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
