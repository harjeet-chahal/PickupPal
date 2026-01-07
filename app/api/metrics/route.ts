import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/permissions";

/**
 * GET /api/metrics
 * Returns platform-wide counts (authenticated users only)
 */
export async function GET() {
    // Require authentication
    const authResult = await requireAuth();
    if (authResult.error) {
        return authResult.error;
    }

    try {
        // Run all counts in parallel
        const [users, games, participations, messages, activeGames] = await Promise.all([
            db.user.count(),
            db.game.count(),
            db.participation.count({
                where: { status: "CONFIRMED" },
            }),
            db.message.count(),
            db.game.count({
                where: {
                    status: "PUBLISHED",
                    startTime: { gte: new Date() },
                },
            }),
        ]);

        return NextResponse.json({
            counts: {
                users,
                games,
                participations,
                messages,
                activeGames,
            },
            generatedAt: new Date().toISOString(),
        });
    } catch (error) {
        console.error("Metrics error:", error);
        return NextResponse.json(
            { error: "Failed to fetch metrics" },
            { status: 500 }
        );
    }
}
