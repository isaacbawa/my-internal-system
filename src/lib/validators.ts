import { z } from 'zod';
import { researchTopicsEnum, researchTiersEnum } from './db/schema';

export const scriptSchema = z.object({
  id: z.number().optional(),
  title: z.string().min(3, 'Title must be at least 3 characters long.'),
  content: z.string().optional(),
});

export const researchEntrySchema = z.object({
  id: z.number().optional(),
  title: z.string().min(3, 'Title must be at least 3 characters long.'),
  content: z.string().optional(),
  source: z.string().optional(),
  topic: z.enum(researchTopicsEnum.enumValues).default('Economics'),
  tier: z.enum(researchTiersEnum.enumValues).default('3'),
  verified: z.boolean().default(false),
  tags: z.array(z.string()).optional(),
});

export const rssFeedSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(2, 'Name must be at least 2 characters long.'),
  url: z.string().url('Please enter a valid URL.'),
});
