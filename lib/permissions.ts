import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { Game } from "@prisma/client";

// =============================================================================
// ERROR RESPONSES
// =============================================================================

export class AuthError extends Error {
    constructor(
        message: string,
        public statusCode: number
    ) {
        super(message);
        this.name = "AuthError";
    }
}

export function unauthorizedResponse(message = "Authentication required") {
    return NextResponse.json({ error: message }, { status: 401 });
}

export function forbiddenResponse(message = "Access denied") {
    return NextResponse.json({ error: message }, { status: 403 });
}

export function notFoundResponse(message = "Resource not found") {
    return NextResponse.json({ error: message }, { status: 404 });
}

// =============================================================================
// AUTH CHECKS
// =============================================================================

/**
 * Require authentication - returns user ID or error response
 * Use in API routes to protect endpoints
 */
export async function requireAuth(): Promise<
    { userId: string; error?: never } | { userId?: never; error: NextResponse }
> {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: unauthorizedResponse() };
    }

    return { userId: session.user.id };
}

/**
 * Get authenticated user ID - throws if not authenticated
 * Use in server actions or when you want to throw on failure
 */
export async function requireAuthOrThrow(): Promise<string> {
    const session = await auth();

    if (!session?.user?.id) {
        throw new AuthError("Authentication required", 401);
    }

    return session.user.id;
}

// =============================================================================
// GAME PERMISSION CHECKS
// =============================================================================

/**
 * Check if the user is the host of a game
 */
export function isHost(userId: string, game: Pick<Game, "hostId">): boolean {
    return game.hostId === userId;
}

/**
 * Require the user to be the host of a game
 * Returns game if authorized, or error response
 */
export async function requireHost(gameId: string): Promise<
    | { game: Game; userId: string; error?: never }
    | { game?: never; userId?: never; error: NextResponse }
> {
    // First check authentication
    const authResult = await requireAuth();
    if (authResult.error) {
        return { error: authResult.error };
    }

    // Fetch the game
    const game = await db.game.findUnique({
        where: { id: gameId },
    });

    if (!game) {
        return { error: notFoundResponse("Game not found") };
    }

    // Check if user is the host
    if (!isHost(authResult.userId, game)) {
        return { error: forbiddenResponse("Only the host can perform this action") };
    }

    return { game, userId: authResult.userId };
}

/**
 * Require the game to exist and optionally check participation
 * Used for routes that need game access but not host privileges
 */
export async function requireGame(gameId: string): Promise<
    | { game: Game; error?: never }
    | { game?: never; error: NextResponse }
> {
    const game = await db.game.findUnique({
        where: { id: gameId },
    });

    if (!game) {
        return { error: notFoundResponse("Game not found") };
    }

    return { game };
}

/**
 * Check if user is a participant in a game
 */
export async function isParticipant(
    userId: string,
    gameId: string
): Promise<boolean> {
    const participation = await db.participation.findUnique({
        where: {
            gameId_userId: {
                gameId,
                userId,
            },
        },
    });

    return participation !== null;
}

/**
 * Require user to be either the host or a confirmed participant
 */
export async function requireGameAccess(gameId: string): Promise<
    | { game: Game; userId: string; isGameHost: boolean; error?: never }
    | { game?: never; userId?: never; isGameHost?: never; error: NextResponse }
> {
    // First check authentication
    const authResult = await requireAuth();
    if (authResult.error) {
        return { error: authResult.error };
    }

    // Fetch the game
    const game = await db.game.findUnique({
        where: { id: gameId },
    });

    if (!game) {
        return { error: notFoundResponse("Game not found") };
    }

    const isGameHost = isHost(authResult.userId, game);

    // If host, allow access
    if (isGameHost) {
        return { game, userId: authResult.userId, isGameHost };
    }

    // Check if participant with CONFIRMED status
    const participation = await db.participation.findUnique({
        where: {
            gameId_userId: {
                gameId,
                userId: authResult.userId,
            },
            status: "CONFIRMED",
        },
    });

    if (!participation) {
        return {
            error: forbiddenResponse("You must be a participant to access this game"),
        };
    }

    return { game, userId: authResult.userId, isGameHost };
}
