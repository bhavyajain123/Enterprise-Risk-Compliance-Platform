import {Request, Response, NextFunction} from "express";
import {z} from "zod";
import AppError from "../utils/AppError.js";

export const validateParams=(schema:z.ZodType)=>{
    return (req:Request, res:Response, next:NextFunction)=>{
        const result= schema.safeParse(req.params);
        if(!result.success){
            const errors= result.error.issues.map((issue)=>({
                field:issue.path.join("."),
                message:issue.message
            }));

            return next(
                new AppError("invalid request parameters",400,errors)
            );
        }
        next();
    };
};