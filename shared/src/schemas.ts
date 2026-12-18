import { z } from 'zod';
import { isCitySlug } from './cities.js';

/**
 * One definition of every input, used by the React forms and by the Lambda
 * handlers. If these ever diverge the client starts sending things the server
 * rejects, so both sides import from here.
 */

export const TRIP_MODES = ['cab', 'train', 'bus', 'flight'] as const;
export type TripMode = (typeof TRIP_MODES)[number];

export const TRIP_STATUSES = ['open', 'full', 'departed', 'cancelled'] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];

export const ALERT_LEVELS = ['info', 'warning', 'severe'] as const;
export type AlertLevel = (typeof ALERT_LEVELS)[number];

export const ALERT_KINDS = ['fog', 'cold', 'clear'] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

/**
 * Asked once, so a woman can post a trip open to women only.
 *
 * `unsaid` is the default and stays a real answer, not a gap to be filled.
 * What it costs is the women-only filter: a trip marked women-only is only
 * listed to accounts that answered `woman`.
 */
export const GENDERS = ['woman', 'man', 'other', 'unsaid'] as const;
export type Gender = (typeof GENDERS)[number];

export const REPORT_REASONS = [
  'harassment',
  'unsafe',
  'impersonation',
  'spam',
  'other',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** A city from our fixed list. Free text is rejected so route keys stay exact. */
export const citySlugSchema = z
  .string()
  .min(1, 'Pick a city')
  .refine(isCitySlug, 'Pick a city from the list');

/** ISO date, no time. */
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(d)), 'Not a real date');

/** 24-hour clock time. */
export const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');

const minutes = (hhmm: string): number => {
  // timeSchema has already matched HH:mm by the time a refine calls this, but
  // the defaults keep it total so it is safe to call from anywhere.
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Today in IST, as YYYY-MM-DD. Trips are posted in local terms. */
export const todayIST = (): string => {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
};

// --- Profile ---

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name').max(60),
  college: z.string().trim().min(2, 'Which college?').max(120),
  homeCity: citySlugSchema,
  gender: z.enum(GENDERS).default('unsaid'),
  emailAlerts: z.boolean().default(true),
});
export type ProfileInput = z.infer<typeof profileSchema>;

// --- Trips ---

export const createTripSchema = z
  .object({
    fromCity: citySlugSchema,
    toCity: citySlugSchema,
    date: dateSchema,
    departStart: timeSchema,
    departEnd: timeSchema,
    mode: z.enum(TRIP_MODES),
    seatsTotal: z.number().int().min(1, 'At least 1').max(6, 'At most 6'),
    notes: z.string().trim().max(200, 'Keep it under 200 characters').optional(),
    /** Where you actually meet. Shown to accepted members only. */
    meetingPoint: z.string().trim().max(120, 'Keep it under 120 characters').optional(),
    /**
     * Set by the poster. The handler refuses it unless the poster answered
     * `woman`, so this cannot be turned on for someone else's trip.
     */
    womenOnly: z.boolean().default(false),
  })
  .refine((t) => t.fromCity !== t.toCity, {
    message: 'Pick two different cities',
    path: ['toCity'],
  })
  .refine((t) => minutes(t.departEnd) > minutes(t.departStart), {
    message: 'The window has to end after it starts',
    path: ['departEnd'],
  })
  .refine((t) => t.date >= todayIST(), {
    message: "That date has passed",
    path: ['date'],
  });
export type CreateTripInput = z.infer<typeof createTripSchema>;

/** Search is looser than create: a past date just returns nothing. */
export const searchTripsSchema = z
  .object({
    from: citySlugSchema,
    to: citySlugSchema,
    date: dateSchema,
    start: timeSchema.default('00:00'),
    end: timeSchema.default('23:59'),
    mode: z.enum(TRIP_MODES).optional(),
  })
  .refine((s) => minutes(s.end) >= minutes(s.start), {
    message: 'The window has to end after it starts',
    path: ['end'],
  });
export type SearchTripsInput = z.infer<typeof searchTripsSchema>;

export const updateTripSchema = z
  .object({
    departStart: timeSchema,
    departEnd: timeSchema,
    seatsTotal: z.number().int().min(1).max(6),
    notes: z.string().trim().max(200),
    meetingPoint: z.string().trim().max(120),
    status: z.enum(TRIP_STATUSES),
  })
  .partial();
export type UpdateTripInput = z.infer<typeof updateTripSchema>;

// --- Join requests ---

export const joinRequestSchema = z.object({
  message: z.string().trim().max(200).optional(),
});
export type JoinRequestInput = z.infer<typeof joinRequestSchema>;

// --- Chat ---

export const sendMessageSchema = z.object({
  tripId: z.string().min(1),
  text: z.string().trim().min(1, 'Say something').max(1000, 'Too long'),
});
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

// --- Reports and blocks ---

export const reportSchema = z.object({
  /** Who is being reported. A trip id alone is not enough to act on. */
  userId: z.string().min(1),
  tripId: z.string().optional(),
  reason: z.enum(REPORT_REASONS),
  detail: z.string().trim().max(500, 'Keep it under 500 characters').optional(),
});
export type ReportInput = z.infer<typeof reportSchema>;

export const blockSchema = z.object({
  userId: z.string().min(1),
});
export type BlockInput = z.infer<typeof blockSchema>;

// --- Assistant ---

export const assistantSchema = z.object({
  question: z.string().trim().min(3, 'Ask something').max(300),
  tripId: z.string().optional(),
});
export type AssistantInput = z.infer<typeof assistantSchema>;

// --- Avatar upload ---

export const avatarUploadSchema = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});
export type AvatarUploadInput = z.infer<typeof avatarUploadSchema>;
