import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/permissions";
import {
    CreateGameSchema,
    ListGamesQuerySchema,
    parseBody,
    formatZodError,
} from "@/lib/validators";
import type { Prisma } from "@prisma/client";

/**
 * POST /api/games
 * Create a new game (authenticated users only)
 */
export async function POST(request: NextRequest) {
    // Require authentication
    const authResult = await requireAuth();
    if (authResult.error) {
        return authResult.error;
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

    const parseResult = parseBody(CreateGameSchema, body);
    if (parseResult.error) {
        return NextResponse.json(
            { error: "Validation failed", details: formatZodError(parseResult.error) },
            { status: 400 }
        );
    }

    const input = parseResult.data;

    // Create the game
    const game = await db.game.create({
        data: {
            title: input.title,
            description: input.description,
            sport: input.sport,
            location: input.location,
            address: input.address,
            latitude: input.latitude,
            longitude: input.longitude,
            startTime: input.startTime,
            endTime: input.endTime,
            minPlayers: input.minPlayers,
            maxPlayers: input.maxPlayers,
            hostId: authResult.userId,
            status: "PUBLISHED",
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

    return NextResponse.json({ game }, { status: 201 });
}

/**
 * GET /api/games
 * List upcoming games with optional filters
 * 
 * Query params:
 * - sport: filter by sport type
 * - from: filter games starting after this date
 * - to: filter games starting before this date
 * - status: filter by game status (default: PUBLISHED)
 * - limit: max results (default: 20, max: 100)
 * - offset: pagination offset (default: 0)
 */
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);

    // Parse query params
    const queryInput = {
        sport: searchParams.get("sport") || undefined,
        from: searchParams.get("from") || undefined,
        to: searchParams.get("to") || undefined,
        status: searchParams.get("status") || undefined,
        limit: searchParams.get("limit") || undefined,
        offset: searchParams.get("offset") || undefined,
    };

    const parseResult = parseBody(ListGamesQuerySchema, queryInput);
    if (parseResult.error) {
        return NextResponse.json(
            { error: "Invalid query parameters", details: formatZodError(parseResult.error) },
            { status: 400 }
        );
    }

    const query = parseResult.data;

    // Build where clause
    const where: Prisma.GameWhereInput = {
        status: query.status ?? "PUBLISHED",
    };

    if (query.sport) {
        where.sport = query.sport;
    }

    if (query.from || query.to) {
        where.startTime = {};
        if (query.from) {
            where.startTime.gte = query.from;
        }
        if (query.to) {
            where.startTime.lte = query.to;
        }
    } else {
        // Default: only show upcoming games
        where.startTime = {
            gte: new Date(),
        };
    }

    // Fetch games
    const [games, total] = await Promise.all([
        db.game.findMany({
            where,
            orderBy: { startTime: "asc" },
            take: query.limit,
            skip: query.offset,
            include: {
                host: {
                    select: {
                        id: true,
                        name: true,
                        image: true,
                    },
                },
                _count: {
                    select: {
                        participations: {
                            where: { status: "CONFIRMED" },
                        },
                    },
                },
            },
        }),
        db.game.count({ where }),
    ]);

    // Transform to include participant count
    const gamesWithCount = games.map((game) => ({
        ...game,
        confirmedCount: game._count.participations,
        _count: undefined,
    }));

    return NextResponse.json({
        games: gamesWithCount,
        pagination: {
            total,
            limit: query.limit,
            offset: query.offset,
            hasMore: query.offset + games.length < total,
        },
    });
}
