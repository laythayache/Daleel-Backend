import { z } from 'zod';

// Enums
export const ItemStatus = z.enum(['draft', 'review', 'published', 'hidden']);
export type ItemStatus = z.infer<typeof ItemStatus>;

export const Language = z.enum(['ar', 'en', 'fr']);
export type Language = z.infer<typeof Language>;

export const SyncJobStatus = z.enum(['running', 'success', 'failed']);
export type SyncJobStatus = z.infer<typeof SyncJobStatus>;

export const UserRole = z.enum(['admin', 'editor']);
export type UserRole = z.infer<typeof UserRole>;

// Pagination
export const PaginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof PaginationQuery>;

// Public API query
export const PublicListQuery = PaginationQuery.extend({
  category: z.string().optional(),
  tag: z.string().optional(),
  language: Language.optional(),
  q: z.string().optional(),
  source: z.string().optional(),
  politicalOrientation: z.string().optional(),
  isWarning: z.coerce.boolean().optional(),
});
export type PublicListQuery = z.infer<typeof PublicListQuery>;

// Admin item filters
export const AdminItemsQuery = PaginationQuery.extend({
  status: ItemStatus.optional(),
  category: z.string().optional(),
  language: Language.optional(),
  q: z.string().optional(),
  channelId: z.string().optional(),
});
export type AdminItemsQuery = z.infer<typeof AdminItemsQuery>;

// Item create/update
export const CreateItemBody = z.object({
  title: z.string().min(1),
  summary: z.string().optional().default(''),
  body: z.string().min(1),
  imageUrl: z.string().url().optional().nullable(),
  sourceUrl: z.string().url().optional().nullable(),
  sourceName: z.string().optional().default(''),
  category: z.string().optional().default(''),
  tags: z.array(z.string()).optional().default([]),
  status: ItemStatus.optional().default('draft'),
  language: Language.optional().default('ar'),
});
export type CreateItemBody = z.infer<typeof CreateItemBody>;

export const UpdateItemBody = CreateItemBody.partial();
export type UpdateItemBody = z.infer<typeof UpdateItemBody>;

export const BulkStatusBody = z.object({
  ids: z.array(z.number().int()).min(1),
  status: ItemStatus,
});
export type BulkStatusBody = z.infer<typeof BulkStatusBody>;

// Channel
export const CreateChannelBody = z.object({
  telegramId: z.string().min(1),
  name: z.string().min(1),
  politicalOrientation: z.string().optional().default(''),
  description: z.string().optional().default(''),
});
export type CreateChannelBody = z.infer<typeof CreateChannelBody>;

export const UpdateChannelBody = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  politicalOrientation: z.string().optional(),
  description: z.string().optional(),
});
export type UpdateChannelBody = z.infer<typeof UpdateChannelBody>;

// Auth
export const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
export type LoginBody = z.infer<typeof LoginBody>;

export const RegisterBody = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: UserRole.optional().default('editor'),
});
export type RegisterBody = z.infer<typeof RegisterBody>;

// API response envelope
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
}

export function paginated<T>(data: T[], total: number, page: number, pageSize: number): ApiResponse<T[]> {
  return {
    success: true,
    data,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export function success<T>(data: T): ApiResponse<T> {
  return { success: true, data };
}

// Warning types
export const WarningType = z.enum([
  'airstrike', 'shelling', 'evacuation', 'military_operation',
  'explosion', 'gunfire', 'roadblock', 'other',
]);
export type WarningType = z.infer<typeof WarningType>;

export const WarningSeverity = z.enum(['critical', 'high', 'medium', 'low']);
export type WarningSeverity = z.infer<typeof WarningSeverity>;

export const CreateWarningAlertBody = z.object({
  itemId: z.number().int(),
  regionName: z.string().min(1),
  regionCode: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  warningType: WarningType,
  severity: WarningSeverity,
  isActive: z.boolean().optional().default(true),
  expiresAt: z.coerce.date().optional(),
});
export type CreateWarningAlertBody = z.infer<typeof CreateWarningAlertBody>;

export const UpdateWarningAlertBody = CreateWarningAlertBody.partial().omit({ itemId: true });
export type UpdateWarningAlertBody = z.infer<typeof UpdateWarningAlertBody>;

// Public warnings query
export const WarningsQuery = PaginationQuery.extend({
  region: z.string().optional(),
  severity: WarningSeverity.optional(),
  warningType: WarningType.optional(),
});
export type WarningsQuery = z.infer<typeof WarningsQuery>;

// Trends query
export const TrendsQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).default(7),
});
export type TrendsQuery = z.infer<typeof TrendsQuery>;
