import { z } from 'zod';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from './constants';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(64, 'Password is too long'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const reportIssueSchema = z.object({
  category: z.enum(['road_damage', 'garbage', 'water_leakage', 'streetlight'], {
    required_error: 'Please select an issue type',
  }),
  severity: z.enum(['low', 'medium', 'high'], {
    required_error: 'Please select a severity level',
  }),
  title: z
    .string()
    .trim()
    .min(5, 'Please enter a short issue title (at least 5 characters)')
    .max(120, 'Title must be under 120 characters'),
  description: z
    .string()
    .trim()
    .min(15, 'Please describe the issue in at least 15 characters')
    .max(1000, 'Description cannot exceed 1000 characters'),
  area: z.string().trim().min(3, 'Area / locality is required').max(120),
  address: z.string().trim().min(5, 'Street address or landmark is required').max(200),
  coordinates: z
    .object({
      lat: z.number(),
      lng: z.number(),
    })
    .optional(),
});

/**
 * Validates uploaded image MIME type, extension and file size (MVP: image uploads only).
 */
export function validateImageFile(file) {
  if (!file) return { valid: true, error: null };

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = ALLOWED_IMAGE_TYPES.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Only JPG, PNG, or WEBP image files are allowed.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image size must be 5 MB or smaller.',
    };
  }

  return { valid: true, error: null };
}
