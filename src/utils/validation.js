/**
 * NOIZY.ai - Validation Schemas
 */

import { z } from 'zod';

// Common schemas
export const emailSchema = z.string().email().toLowerCase().max(255);
export const passwordSchema = z.string().min(8).max(128);
export const phoneSchema = z.string().regex(/^\+?[1-9]\d{1,14}$/).optional();
export const uuidSchema = z.string().uuid();
export const slugSchema = z.string().regex(/^[a-z0-9-]+$/).min(2).max(50);

// User schemas
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: phoneSchema,
  timezone: z.string().max(50).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  remember: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: phoneSchema,
  timezone: z.string().max(50).optional(),
  language: z.string().max(10).optional(),
  preferredAgent: z.enum(['nova', 'atlas', 'ember', 'sage', 'luna', 'phoenix']).optional(),
});

// Organization schemas
export const createOrgSchema = z.object({
  name: z.string().min(2).max(100),
  slug: slugSchema.optional(),
  website: z.string().url().optional(),
  industry: z.string().max(50).optional(),
  size: z.enum(['1-10', '11-50', '51-200', '201-500', '500+']).optional(),
});

// Conversation schemas
export const createConversationSchema = z.object({
  agentId: z.enum(['nova', 'atlas', 'ember', 'sage', 'luna', 'phoenix']).optional(),
  title: z.string().max(200).optional(),
  channel: z.enum(['web', 'voice', 'sms', 'email', 'api']).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(32000),
  contentType: z.enum(['text', 'audio', 'image', 'file']).optional(),
  attachments: z.array(z.object({
    type: z.string(),
    url: z.string().url(),
    name: z.string(),
    size: z.number(),
  })).optional(),
});

// Contact schemas
export const createContactSchema = z.object({
  email: emailSchema.optional(),
  phone: phoneSchema,
  firstName: z.string().max(50).optional(),
  lastName: z.string().max(50).optional(),
  company: z.string().max(100).optional(),
  jobTitle: z.string().max(100).optional(),
  source: z.enum(['manual', 'import', 'form', 'api', 'booking', 'chat']).optional(),
  tags: z.array(z.string()).optional(),
  customFields: z.record(z.any()).optional(),
});

// Deal schemas
export const createDealSchema = z.object({
  name: z.string().min(1).max(200),
  contactId: uuidSchema.optional(),
  companyId: uuidSchema.optional(),
  amount: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  stage: z.enum(['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost']).optional(),
  expectedCloseDate: z.string().datetime().optional(),
  source: z.string().max(100).optional(),
});

// Booking schemas
export const createBookingTypeSchema = z.object({
  name: z.string().min(1).max(100),
  slug: slugSchema.optional(),
  description: z.string().max(1000).optional(),
  duration: z.number().min(5).max(480),
  bufferBefore: z.number().min(0).max(120).optional(),
  bufferAfter: z.number().min(0).max(120).optional(),
  price: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  requiresPayment: z.boolean().optional(),
});

export const createBookingSchema = z.object({
  bookingTypeId: uuidSchema,
  startTime: z.string().datetime(),
  guestName: z.string().min(1).max(100),
  guestEmail: emailSchema,
  guestPhone: phoneSchema,
  guestTimezone: z.string().max(50).optional(),
  notes: z.string().max(1000).optional(),
  answers: z.record(z.any()).optional(),
});

// Payment schemas
export const createPaymentIntentSchema = z.object({
  amount: z.number().min(50),
  currency: z.string().length(3).optional(),
  description: z.string().max(500).optional(),
  metadata: z.record(z.string()).optional(),
});

// Webhook schemas
export const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().min(16).optional(),
});

// API Key schemas
export const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z.array(z.string()).optional(),
  expiresAt: z.string().datetime().optional(),
});

// Pagination
export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

// Date range
export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});
