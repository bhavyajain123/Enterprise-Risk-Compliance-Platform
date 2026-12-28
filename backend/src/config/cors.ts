
import cors from "cors";
import env from "./environment.js";
// Every Vercel deployment gets its own URL; accept all of this account's.
const vercelDeployment =
  /^https:\/\/[a-z0-9-]+-bhavy1907-7852s-projects\.vercel\.app$/;

const corsOptions: cors.CorsOptions =
{
origin: (origin, callback) => {
  if (
    !origin ||
    origin === "https://ercp-frontend.vercel.app" ||
    env.corsOrigins.includes(origin) ||
    vercelDeployment.test(origin)
  ) {
    return callback(null, true);
  }

  console.error("Blocked CORS Origin:", origin);

  return callback(new Error("Origin not allowed by CORS"));
},

  methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
  allowedHeaders:["Content-Type","Authorization","X-Organization-Id"],

  credentials: true
};

const corsMiddleware =cors(corsOptions);

export default corsMiddleware;
