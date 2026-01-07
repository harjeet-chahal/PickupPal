import { z } from "zod";

// =============================================================================
// ENUMS (matching Prisma schema)
// =============================================================================

export const SportEnum = z.enum([
    "BASKETBALL",
    "SOCCER",
    "FOOTBALL",
    "VOLLEYBALL",
    "TENNIS",
    "BASEBALL",
    "HOCKEY",
    "ULTIMATE_FRISBEE",
    "PICKLEBALL",
    "OTHER",
]);

export const GameStatusEnum = z.enum([
    "DRAFT",
    "PUBLISHED",
    "CANCELLED",
    "COMPLETED",
]);

export const ParticipationStatusEnum = z.enum([
    "PENDING",
    "CONFIRMED",
    "DECLINED",
    "WAITLISTED",
]);

// =============================================================================
// GAME SCHEMAS
// =============================================================================

/**
 * Schema for creating a new game
 */
export const CreateGameSchema = z.object({
    title: z
        .string()
        .min(3, "Title must be at least 3 characters")
        .max(100, "Title must be at most 100 characters"),
    description: z.string().max(1000, "Description too long").optional(),
    sport: SportEnum,
    location: z.string().min(1, "Location is required").max(200),
    address: z.string().max(300).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    startTime: z.coerce.date().refine((date) => date > new Date(), {
        message: "Start time must be in the future",
    }),
    endTime: z.coerce.date().optional(),
    minPlayers: z.number().int().min(2).default(2),
    maxPlayers: z.number().int().min(2).max(100),
    feeCents: z.number().int().min(0).optional(),
});

export type CreateGameInput = z.infer<typeof CreateGameSchema>;

/**
 * Schema for updating a game (host only)
 */
export const UpdateGameSchema = z.object({
    title: z
        .string()
        .min(3, "Title must be at least 3 characters")
        .max(100, "Title must be at most 100 characters")
        .optional(),
    description: z.string().max(1000, "Description too long").optional(),
    location: z.string().min(1).max(200).optional(),
    address: z.string().max(300).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    maxPlayers: z.number().int().min(2).max(100).optional(),
    feeCents: z.number().int().min(0).optional(),
    status: GameStatusEnum.optional(),
});

export type UpdateGameInput = z.infer<typeof UpdateGameSchema>;

/**
 * Schema for listing games query params
 */
export const ListGamesQuerySchema = z.object({
    sport: SportEnum.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    status: GameStatusEnum.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
});

export type ListGamesQuery = z.infer<typeof ListGamesQuerySchema>;

// =============================================================================
// PARTICIPATION SCHEMAS
// =============================================================================

export const JoinGameSchema = z.object({
    gameId: z.string().cuid(),
});

export const UpdateParticipationSchema = z.object({
    status: ParticipationStatusEnum,
});

// =============================================================================
// USER SCHEMAS
// =============================================================================

export const UpdateUserSportSchema = z.object({
    sport: SportEnum,
    skillLevel: z.number().int().min(1).max(10),
});

// =============================================================================
// HELPER: Parse with nice errors
// =============================================================================

export function parseBody<T>(
    schema: z.ZodSchema<T>,
    data: unknown
): { data: T; error?: never } | { data?: never; error: z.ZodError } {
    const result = schema.safeParse(data);
    if (result.success) {
        return { data: result.data };
    }
    return { error: result.error };
}

export function formatZodError(error: z.ZodError): string {
    return error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ");
}
