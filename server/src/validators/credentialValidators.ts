import { z } from 'zod';

const managers = z.array(z.string().min(1)).max(50);

export const createCredentialSchema = z.object({
  platform: z.string().trim().min(1, 'Platform is required').max(120),
  url: z.string().trim().max(500).optional().default(''),
  username: z.string().trim().max(200).optional().default(''),
  password: z.string().max(500).optional().default(''),
  googleSignIn: z.boolean().optional().default(false),
  passwordSignIn: z.boolean().optional().default(true),
  notes: z.string().max(4000).optional().default(''),
  managers: managers.optional().default([]),
});

/** A blank or missing `password` keeps the stored one; `clearPassword` removes it. */
export const updateCredentialSchema = z.object({
  platform: z.string().trim().min(1).max(120).optional(),
  url: z.string().trim().max(500).optional(),
  username: z.string().trim().max(200).optional(),
  password: z.string().max(500).optional(),
  clearPassword: z.boolean().optional(),
  googleSignIn: z.boolean().optional(),
  passwordSignIn: z.boolean().optional(),
  notes: z.string().max(4000).optional(),
  managers: managers.optional(),
});

export const listCredentialQuerySchema = z.object({
  search: z.string().trim().optional(),
  manager: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});
