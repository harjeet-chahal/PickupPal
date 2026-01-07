import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/permissions";
import { db } from "@/lib/db";

/**
 * GET /api/users/me
 * Returns the current authenticated user's profile
 * 
 * Response:
 * - 200: User profile data
 * - 401: Not authenticated
 */
export async function GET() {
    const authResult = await requireAuth();

    if (authResult.error) {
        return authResult.error;
    }

    const user = await db.user.findUnique({
        where: { id: authResult.userId },
        select: {
            id: true,
            email: true,
            name: true,
            image: true,
            emailVerified: true,
            createdAt: true,
            updatedAt: true,
            sports: {
                select: {
                    id: true,
                    sport: true,
                    skillLevel: true,
                },
            },
            _count: {
                select: {
                    hostedGames: true,
                    participations: true,
                },
            },
        },
    });

    if (!user) {
        return unauthorizedResponse("User not found");
    }

    return NextResponse.json({
        user: {
            ...user,
            stats: {
                gamesHosted: user._count.hostedGames,
                gamesJoined: user._count.participations,
            },
        },
    });
}
