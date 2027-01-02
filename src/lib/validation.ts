import { z } from "zod";
export const contactSchema = z.object({name:z.string().trim().min(2).max(100),phone:z.string().trim().min(5).max(30),email:z.string().trim().email().max(160).optional().or(z.literal("")),service:z.string().trim().min(1).max(160).optional(),message:z.string().trim().min(10).max(3000),website:z.string().optional(),turnstileToken:z.string().min(1).max(4096)});
