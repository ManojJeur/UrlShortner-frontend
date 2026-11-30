import { z } from 'zod';

export const urlSchema = z.string().trim().min(1, 'Add a destination URL').max(2048, 'URL must be 2,048 characters or less').refine((value) => { try { const parsed = new URL(value); return ['http:', 'https:'].includes(parsed.protocol) && Boolean(parsed.hostname); } catch { return false; } }, 'Enter a valid HTTP or HTTPS URL');
export const aliasSchema = z.string().trim().max(32, 'Alias can be up to 32 characters').regex(/^[a-zA-Z0-9_-]*$/, 'Use letters, numbers, underscores, or hyphens').optional();
export function normalizeUrl(value: string) { const trimmed = value.trim(); return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`; }
