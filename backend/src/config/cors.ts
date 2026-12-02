
import cors from "cors";
import env from "./environment.js";
const corsOptions: cors.CorsOptions =
{
origin: (origin, callback) => {
  console.log("Incoming Origin:", origin);
  console.log("Allowed Origins:", env.corsOrigins);

  if (!origin || env.corsOrigins.includes(origin)) {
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
