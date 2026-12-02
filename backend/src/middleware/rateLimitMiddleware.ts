import {Request,Response} from "express";
import {rateLimit} from "express-rate-limit";


export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV !== "production" ? 1000 : 200,
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req: Request, res: Response) => {
    return res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later."
    });
  }
});


export const authLimiter= rateLimit({
      windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,

  handler:(req:Request, res:Response)=>{
    return res.status(429).json({
        success:false,
        message:"too many authentication attempts.please try again after 15 mins"
    });
  }
});