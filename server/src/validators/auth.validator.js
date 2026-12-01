import { z } from 'zod';
import { env } from '../config/env.js';

const campusEmailSchema = z
  .string()
  .email('Valid email is required')
  .transform((val) => val.trim().toLowerCase())
  .refine(
    (email) => email.endsWith(`@${env.allowedEmailDomain}`),
    `Only campus emails (@${env.allowedEmailDomain}) are allowed`
  );

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: campusEmailSchema,
    studentId: z.string().trim().min(3).max(40).optional(),
    password: z.string().min(8, 'Password must be at least 8 characters').max(100)
  })
});

export const verifyEmailSchema = z.object({
  body: z.object({
    email: campusEmailSchema,
    token: z.string().trim().min(6)
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: campusEmailSchema,
    password: z.string().min(1)
  })
});
