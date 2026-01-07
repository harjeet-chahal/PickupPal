import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, notFoundResponse } from "@/lib/permissions";

interface RouteParams {
    params: Promise<{ gameId: string }>;
}

/**
 * POST /api/games/[gameId]/leave
 * Leave a game
 * 
 * - Deletes the user's participation
 * - If a CONFIRMED spot opens, promotes the earliest waitlisted user
 * 
 * Uses a transaction to prevent race conditions (double promotion)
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
            // 1. Check game exists
            const game = await tx.game.findUnique({
                where: { id: gameId },
                select: {
                    id: true,
                    maxPlayers: true,
                    hostId: true,
                },
            });

            if (!game) {
                throw new Error("GAME_NOT_FOUND");
            }

            // Host cannot leave their own game
            if (game.hostId === userId) {
                throw new Error("HOST_CANNOT_LEAVE");
            }

            // 2. Find user's participation
            const participation = await tx.participation.findUnique({
                where: {
                    gameId_userId: { gameId, userId },
                },
            });

            if (!participation) {
                throw new Error("NOT_PARTICIPATING");
            }

            const wasConfirmed = participation.status === "CONFIRMED";

            // 3. Delete the participation
            await tx.participation.delete({
                where: {
                    gameId_userId: { gameId, userId },
                },
            });

            // 4. If user was CONFIRMED, promote next waitlisted user
            let promotedUser = null;
            if (wasConfirmed) {
                // Find the waitlisted user with the lowest rank
                const nextInLine = await tx.participation.findFirst({
                    where: {
                        gameId,
                        status: "WAITLISTED",
                    },
                    orderBy: {
                        waitlistRank: "asc",
                    },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                });

                if (nextInLine) {
                    // Promote them to CONFIRMED
                    await tx.participation.update({
                        where: { id: nextInLine.id },
                        data: {
                            status: "CONFIRMED",
                            waitlistRank: null,
                        },
                    });

                    promotedUser = nextInLine.user;

                    // Re-rank remaining waitlisted users
                    await tx.$executeRaw`
            UPDATE "Participation"
            SET "waitlistRank" = "waitlistRank" - 1
            WHERE "gameId" = ${gameId}
              AND "status" = 'WAITLISTED'
              AND "waitlistRank" IS NOT NULL
          `;
                }
            } else if (participation.status === "WAITLISTED") {
                // Re-rank users after this one
                await tx.$executeRaw`
          UPDATE "Participation"
          SET "waitlistRank" = "waitlistRank" - 1
          WHERE "gameId" = ${gameId}
            AND "status" = 'WAITLISTED'
            AND "waitlistRank" > ${participation.waitlistRank}
        `;
            }

            // 5. Get updated counts
            const confirmedCount = await tx.participation.count({
                where: {
                    gameId,
                    status: "CONFIRMED",
                },
            });

            const waitlistCount = await tx.participation.count({
                where: {
                    gameId,
                    status: "WAITLISTED",
                },
            });

            return {
                promotedUser,
                confirmedCount,
                waitlistCount,
                maxPlayers: game.maxPlayers,
            };
        });

        return NextResponse.json({
            message: "Successfully left the game",
            promotedUser: result.promotedUser
                ? {
                    message: `${result.promotedUser.name || result.promotedUser.email} was promoted from waitlist`,
                    user: result.promotedUser,
                }
                : null,
            stats: {
                confirmedCount: result.confirmedCount,
                waitlistCount: result.waitlistCount,
                spotsRemaining: Math.max(0, result.maxPlayers - result.confirmedCount),
            },
        });
    } catch (error) {
        if (error instanceof Error) {
            switch (error.message) {
                case "GAME_NOT_FOUND":
                    return notFoundResponse("Game not found");
                case "HOST_CANNOT_LEAVE":
                    return NextResponse.json(
                        { error: "Host cannot leave their own game. Cancel the game instead." },
                        { status: 400 }
                    );
                case "NOT_PARTICIPATING":
                    return NextResponse.json(
                        { error: "You are not a participant in this game" },
                        { status: 400 }
                    );
            }
        }
        console.error("Leave game error:", error);
        return NextResponse.json(
            { error: "Failed to leave game" },
            { status: 500 }
        );
    }
}
