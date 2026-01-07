import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, notFoundResponse } from "@/lib/permissions";

interface RouteParams {
    params: Promise<{ gameId: string }>;
}

/**
 * POST /api/games/[gameId]/join
 * Join a game as a participant
 * 
 * - If confirmed count < maxPlayers: CONFIRMED
 * - Else: WAITLISTED with next waitlistRank
 * 
 * Uses a transaction to prevent race conditions (overbooking)
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    // Require authentication
    const authResult = await requireAuth();
    if (authResult.error) {
        return authResult.error;
    }

    const userId = authResult.userId;

    try {
        const result = await db.$transaction(async (tx) => {
            // 1. Get the game
            const game = await tx.game.findUnique({
                where: { id: gameId },
                select: {
                    id: true,
                    maxPlayers: true,
                    status: true,
                    hostId: true,
                    startTime: true,
                },
            });

            if (!game) {
                throw new Error("GAME_NOT_FOUND");
            }

            // Check game is still joinable
            if (game.status !== "PUBLISHED") {
                throw new Error("GAME_NOT_ACTIVE");
            }

            if (game.startTime < new Date()) {
                throw new Error("GAME_ALREADY_STARTED");
            }

            // 2. Check if user is already participating
            const existingParticipation = await tx.participation.findUnique({
                where: {
                    gameId_userId: { gameId, userId },
                },
            });

            if (existingParticipation) {
                if (
                    existingParticipation.status === "CONFIRMED" ||
                    existingParticipation.status === "WAITLISTED"
                ) {
                    throw new Error("ALREADY_JOINED");
                }
                // If DECLINED or PENDING, we'll update it below
            }

            // 3. Count current confirmed participants
            const confirmedCount = await tx.participation.count({
                where: {
                    gameId,
                    status: "CONFIRMED",
                },
            });

            // 4. Determine status
            const hasSpace = confirmedCount < game.maxPlayers;
            const newStatus = hasSpace ? "CONFIRMED" : "WAITLISTED";

            // 5. Get next waitlist rank if needed
            let waitlistRank: number | null = null;
            if (!hasSpace) {
                const maxRank = await tx.participation.aggregate({
                    where: {
                        gameId,
                        status: "WAITLISTED",
                    },
                    _max: {
                        waitlistRank: true,
                    },
                });
                waitlistRank = (maxRank._max.waitlistRank ?? 0) + 1;
            }

            // 6. Create or update participation
            const participation = await tx.participation.upsert({
                where: {
                    gameId_userId: { gameId, userId },
                },
                create: {
                    gameId,
                    userId,
                    status: newStatus,
                    waitlistRank,
                },
                update: {
                    status: newStatus,
                    waitlistRank,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            image: true,
                        },
                    },
                    game: {
                        select: {
                            id: true,
                            title: true,
                        },
                    },
                },
            });

            return {
                participation,
                confirmedCount: hasSpace ? confirmedCount + 1 : confirmedCount,
                maxPlayers: game.maxPlayers,
            };
        });

        return NextResponse.json({
            message:
                result.participation.status === "CONFIRMED"
                    ? "Successfully joined the game!"
                    : `Added to waitlist (position ${result.participation.waitlistRank})`,
            participation: result.participation,
            spotsRemaining: Math.max(
                0,
                result.maxPlayers - result.confirmedCount
            ),
        });
    } catch (error) {
        if (error instanceof Error) {
            switch (error.message) {
                case "GAME_NOT_FOUND":
                    return notFoundResponse("Game not found");
                case "GAME_NOT_ACTIVE":
                    return NextResponse.json(
                        { error: "This game is no longer accepting participants" },
                        { status: 400 }
                    );
                case "GAME_ALREADY_STARTED":
                    return NextResponse.json(
                        { error: "This game has already started" },
                        { status: 400 }
                    );
                case "ALREADY_JOINED":
                    return NextResponse.json(
                        { error: "You have already joined this game" },
                        { status: 409 }
                    );
            }
        }
        console.error("Join game error:", error);
        return NextResponse.json(
            { error: "Failed to join game" },
            { status: 500 }
        );
    }
}
