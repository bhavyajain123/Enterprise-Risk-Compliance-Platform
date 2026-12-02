import type {Request,Response,NextFunction,ErrorRequestHandler} from "express";
import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

const errorMiddleware: ErrorRequestHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void =>{
  if (res.headersSent) {return next(error);}

  console.error("API Error:", error);
  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown[] | undefined;

  if (error instanceof AppError){statusCode = error.statusCode;
    message = error.message;
    errors = error.errors;
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Database validation failed";

    errors = Object.values(error.errors).map((item) => ({field: item.path, message: item.message
    }));
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = "Invalid resource ID";
  } else if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {statusCode = 409;message = "Duplicate value already exists";
  } else if (
    error instanceof SyntaxError &&
    "body" in error
  ) {
    statusCode = 400;
    message = "Invalid JSON request body";
  }

  const isProduction = process.env.NODE_ENV === "production";

  if (statusCode >= 500 && isProduction) {
    message = "Internal server error";
    errors = undefined;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {})
  });
};

export default errorMiddleware;