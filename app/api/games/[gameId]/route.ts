import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
    requireHost,
    notFoundResponse,
} from "@/lib/permissions";
import {
    UpdateGameSchema,
    parseBody,
    formatZodError,
} from "@/lib/validators";

interface RouteParams {
    params: Promise<{ gameId: string }>;
}

/**
 * GET /api/games/[gameId]
 * Get full game details including roster, waitlist, and teams
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    const game = await db.game.findUnique({
        where: { id: gameId },
        include: {
            host: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true,
                },
            },
            participations: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            image: true,
                        },
                    },
                },
                orderBy: { createdAt: "asc" },
            },
            teams: {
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
            },
            messages: {
                take: 50,
                orderBy: { createdAt: "desc" },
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

    if (!game) {
        return notFoundResponse("Game not found");
    }

    // Organize participants by status
    const confirmed = game.participations.filter((p) => p.status === "CONFIRMED");
    const waitlist = game.participations.filter((p) => p.status === "WAITLISTED");
    const pending = game.participations.filter((p) => p.status === "PENDING");

    return NextResponse.json({
        game: {
            id: game.id,
            title: game.title,
            description: game.description,
            sport: game.sport,
            status: game.status,
            location: game.location,
            address: game.address,
            latitude: game.latitude,
            longitude: game.longitude,
            startTime: game.startTime,
            endTime: game.endTime,
            minPlayers: game.minPlayers,
            maxPlayers: game.maxPlayers,
            createdAt: game.createdAt,
            updatedAt: game.updatedAt,
            host: game.host,
            roster: {
                confirmed: confirmed.map((p) => ({
                    id: p.id,
                    user: p.user,
                    joinedAt: p.createdAt,
                })),
                waitlist: waitlist.map((p) => ({
                    id: p.id,
                    user: p.user,
                    joinedAt: p.createdAt,
                })),
                pending: pending.map((p) => ({
                    id: p.id,
                    user: p.user,
                    joinedAt: p.createdAt,
                })),
            },
            teams: game.teams.map((team) => ({
                id: team.id,
                name: team.name,
                color: team.color,
                members: team.members.map((m) => ({
                    id: m.id,
                    user: m.user,
                    isCaptain: m.isCaptain,
                })),
            })),
            recentMessages: game.messages.reverse(),
            stats: {
                confirmedCount: confirmed.length,
                waitlistCount: waitlist.length,
                spotsRemaining: Math.max(0, game.maxPlayers - confirmed.length),
                isFull: confirmed.length >= game.maxPlayers,
            },
        },
    });
}

/**
 * PATCH /api/games/[gameId]
 * Update a game (host only)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    // Require host permission
    const hostResult = await requireHost(gameId);
    if (hostResult.error) {
        return hostResult.error;
    }

    // Parse and validate body
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Invalid JSON body" },
            { status: 400 }
        );
    }

    const parseResult = parseBody(UpdateGameSchema, body);
    if (parseResult.error) {
        return NextResponse.json(
            { error: "Validation failed", details: formatZodError(parseResult.error) },
            { status: 400 }
        );
    }

    const input = parseResult.data;

    // Validate startTime if provided
    if (input.startTime && input.startTime <= new Date()) {
        return NextResponse.json(
            { error: "Start time must be in the future" },
            { status: 400 }
        );
    }

    // Update the game
    const updatedGame = await db.game.update({
        where: { id: gameId },
        data: {
            ...(input.title && { title: input.title }),
            ...(input.description !== undefined && { description: input.description }),
            ...(input.location && { location: input.location }),
            ...(input.address !== undefined && { address: input.address }),
            ...(input.latitude !== undefined && { latitude: input.latitude }),
            ...(input.longitude !== undefined && { longitude: input.longitude }),
            ...(input.startTime && { startTime: input.startTime }),
            ...(input.endTime !== undefined && { endTime: input.endTime }),
            ...(input.maxPlayers && { maxPlayers: input.maxPlayers }),
            ...(input.status && { status: input.status }),
        },
        include: {
            host: {
                select: {
                    id: true,
                    name: true,
                    image: true,
                },
            },
        },
    });

    return NextResponse.json({ game: updatedGame });
}

/**
 * DELETE /api/games/[gameId]
 * Cancel a game (host only) - sets status to CANCELLED
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    // Require host permission
    const hostResult = await requireHost(gameId);
    if (hostResult.error) {
        return hostResult.error;
    }

    // Cancel the game (soft delete)
    const cancelledGame = await db.game.update({
        where: { id: gameId },
        data: { status: "CANCELLED" },
    });

    return NextResponse.json({
        message: "Game cancelled successfully",
        game: cancelledGame,
    });
}
