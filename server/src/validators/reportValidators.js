import { z } from 'zod';

const numericField = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') return undefined;
  return Number(val);
}, z.number().finite().optional());

export const createReportSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(120),
  description: z
    .string()
    .trim()
    .min(15, 'Description must be at least 15 characters')
    .max(1000),
  category: z.enum(['road_damage', 'garbage', 'water_leakage', 'streetlight']),
  severity: z.enum(['low', 'medium', 'high']),
  area: z.string().trim().min(3, 'Area / locality is required').max(120),
  address: z.string().trim().min(5, 'Address or landmark is required').max(200),
  lat: numericField,
  lng: numericField,
  pinX: numericField,
  pinY: numericField,
});

export const editReportSchema = z.object({
  title: z.string().trim().min(5).max(120).optional(),
  description: z.string().trim().min(15).max(1000).optional(),
  category: z.enum(['road_damage', 'garbage', 'water_leakage', 'streetlight']).optional(),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  area: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().min(4).max(200).optional(),
  coordinates: z
    .object({
      lat: z.number().finite(),
      lng: z.number().finite(),
    })
    .optional(),
  priority: z.enum(['Low', 'Medium', 'High']).optional(),
  assignedDepartmentId: z
    .enum(['dept_pwd', 'dept_municipal', 'dept_electricity', 'dept_water'])
    .optional(),
  assignedOfficerId: z.string().trim().optional(),
  editSummary: z.string().trim().max(300).optional(),
});

export const reviewDecisionSchema = z.object({
  decision: z.enum(['Approved', 'Rejected']),
  finalCategory: z.enum(['road_damage', 'garbage', 'water_leakage', 'streetlight']).optional(),
  finalPriority: z.enum(['Low', 'Medium', 'High']).optional(),
  assignedDepartmentId: z
    .enum(['dept_pwd', 'dept_municipal', 'dept_electricity', 'dept_water'])
    .optional(),
  assignedOfficerId: z.string().trim().optional(),
  note: z.string().trim().max(500).optional(),
});

export const officerUpdateSchema = z.object({
  nextStatus: z.enum(['Assigned', 'In Progress', 'Resolved']).optional(),
  note: z.string().trim().min(3, 'Please provide a progress or resolution note').max(500),
});
