import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, notFoundResponse } from "@/lib/permissions";

interface RouteParams {
    params: Promise<{ gameId: string }>;
}

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, number>();
const RATE_LIMIT_WINDOW_MS = 2000; // 2 seconds between messages

function checkRateLimit(userId: string): boolean {
    const lastMessageTime = rateLimitMap.get(userId);
    const now = Date.now();

    if (lastMessageTime && now - lastMessageTime < RATE_LIMIT_WINDOW_MS) {
        return false; // Rate limited
    }

    rateLimitMap.set(userId, now);
    return true;
}

// Clean up old entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [userId, time] of rateLimitMap.entries()) {
        if (now - time > RATE_LIMIT_WINDOW_MS * 10) {
            rateLimitMap.delete(userId);
        }
    }
}, 60000); // Clean every minute

/**
 * GET /api/games/[gameId]/messages
 * Fetch paginated messages for a game (newest last)
 * 
 * Query params:
 * - limit: max messages (default: 50, max: 100)
 * - before: cursor for pagination (message ID)
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;
    const { searchParams } = new URL(request.url);

    const limit = Math.min(
        Math.max(1, parseInt(searchParams.get("limit") || "50")),
        100
    );
    const before = searchParams.get("before");

    // Check game exists
    const game = await db.game.findUnique({
        where: { id: gameId },
        select: { id: true },
    });

    if (!game) {
        return notFoundResponse("Game not found");
    }

    // Build query
    const messages = await db.message.findMany({
        where: {
            gameId,
            ...(before && { id: { lt: before } }),
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    image: true,
                },
            },
        },
    });

    // Reverse to get oldest-to-newest order for display
    const orderedMessages = messages.reverse();

    return NextResponse.json({
        messages: orderedMessages,
        pagination: {
            hasMore: messages.length === limit,
            nextCursor: messages.length > 0 ? messages[messages.length - 1].id : null,
        },
    });
}

/**
 * POST /api/games/[gameId]/messages
 * Send a message to the game chat
 * 
 * Body: { content: string }
 * Rate limited: 1 message per 2 seconds per user
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
    const { gameId } = await params;

    // Require authentication
    const authResult = await requireAuth();
    if (authResult.error) {
        return authResult.error;
    }

    const userId = authResult.userId;

    // Check rate limit
    if (!checkRateLimit(userId)) {
        return NextResponse.json(
            { error: "Please wait before sending another message" },
            { status: 429 }
        );
    }

    // Parse body
    let body: { content?: string };
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Invalid JSON body" },
            { status: 400 }
        );
    }

    // Validate content
    const content = body.content?.trim();
    if (!content) {
        return NextResponse.json(
            { error: "Message content is required" },
            { status: 400 }
        );
    }

    if (content.length > 500) {
        return NextResponse.json(
            { error: "Message must be 500 characters or less" },
            { status: 400 }
        );
    }

    // Check game exists
    const game = await db.game.findUnique({
        where: { id: gameId },
        select: { id: true, status: true },
    });

    if (!game) {
        return notFoundResponse("Game not found");
    }

    // Create message
    const message = await db.message.create({
        data: {
            gameId,
            userId,
            content,
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    image: true,
                },
            },
        },
    });

    return NextResponse.json({ message }, { status: 201 });
}
