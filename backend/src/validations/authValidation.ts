import {z}from "zod";
export const registerSchema= z.object({
    name:z
    .string()
    .trim()
    .min(2,"name must contain at least 2 chars"),
    email:z
    .string()
    .trim()
    .email("please enter a vlaid email")
    .transform((value)=> value.toLowerCase()),

    password:z
    .string()
    .min(8,"password must contain atleast 8 character")
});
export const loginSchema= z.object({
    email:z
    .string()
    .trim()
    .email("please enter a valid email")
    .transform((value)=> value.toLowerCase()),
    password:z
    .string()
    .min(1,"password is required")
});