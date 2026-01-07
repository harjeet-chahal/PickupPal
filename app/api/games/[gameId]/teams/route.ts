import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/permissions";
import { balanceTeams, type Player } from "@/lib/teamBalance";

interface RouteParams {
    params: Promise<{ gameId: string }>;
}

/**
 * POST /api/games/[gameId]/teams
 * Generate balanced teams for a game (host only)
 * 
 * - Fetches confirmed participants with their skill levels
 * - Uses greedy balancing algorithm to create Team A and Team B
 * - Persists teams and team members (replaces existing)
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    // Require host permission
    const hostResult = await requireHost(gameId);
    if (hostResult.error) {
        return hostResult.error;
    }

    const game = hostResult.game;

    try {
        const result = await db.$transaction(async (tx) => {
            // 1. Get confirmed participants with their skill for this sport
            const participations = await tx.participation.findMany({
                where: {
                    gameId,
                    status: "CONFIRMED",
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            sports: {
                                where: { sport: game.sport },
                                select: { skillLevel: true },
                            },
                        },
                    },
                },
            });

            if (participations.length < 2) {
                throw new Error("INSUFFICIENT_PLAYERS");
            }

            // 2. Build player list with skill levels
            const players: Player[] = participations.map((p) => ({
                id: p.userId,
                name: p.user.name,
                // Use sport-specific skill if available, otherwise default to 5
                skillLevel: p.user.sports[0]?.skillLevel ?? 5,
            }));

            // 3. Balance teams
            const assignment = balanceTeams(players);

            // 4. Delete existing teams for this game
            await tx.teamMember.deleteMany({
                where: {
                    team: { gameId },
                },
            });
            await tx.team.deleteMany({
                where: { gameId },
            });

            // 5. Create new teams
            const teamA = await tx.team.create({
                data: {
                    gameId,
                    name: "Team A",
                    color: "#3b82f6", // blue
                    members: {
                        create: assignment.teamA.map((player, index) => ({
                            userId: player.id,
                            isCaptain: index === 0, // First player is captain (highest skill)
                        })),
                    },
                },
                include: {
                    members: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    name: true,
                                    image: true,
                                },
                            },
                        },
                    },
                },
            });

            const teamB = await tx.team.create({
                data: {
                    gameId,
                    name: "Team B",
                    color: "#ef4444", // red
                    members: {
                        create: assignment.teamB.map((player, index) => ({
                            userId: player.id,
                            isCaptain: index === 0,
                        })),
                    },
                },
                include: {
                    members: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    name: true,
                                    image: true,
                                },
                            },
                        },
                    },
                },
            });

            return {
                teamA: {
                    ...teamA,
                    totalSkill: assignment.teamASkill,
                    avgSkill: assignment.teamASkill / assignment.teamA.length,
                },
                teamB: {
                    ...teamB,
                    totalSkill: assignment.teamBSkill,
                    avgSkill: assignment.teamBSkill / assignment.teamB.length,
                },
                skillDiff: assignment.skillDiff,
            };
        });

        return NextResponse.json({
            message: "Teams generated successfully",
            teams: result,
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "INSUFFICIENT_PLAYERS") {
                return NextResponse.json(
                    { error: "Need at least 2 confirmed players to generate teams" },
                    { status: 400 }
                );
            }
        }
        console.error("Team generation error:", error);
        return NextResponse.json(
            { error: "Failed to generate teams" },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/games/[gameId]/teams
 * Clear teams for a game (host only)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    // Require host permission
    const hostResult = await requireHost(gameId);
    if (hostResult.error) {
        return hostResult.error;
    }

    await db.$transaction(async (tx) => {
        await tx.teamMember.deleteMany({
            where: {
                team: { gameId },
            },
        });
        await tx.team.deleteMany({
            where: { gameId },
        });
    });

    return NextResponse.json({
        message: "Teams cleared successfully",
    });
}
