import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { encode } from "next-auth/jwt";

const DEMO_USER_EMAIL = "demo@pickuppal.app";

/**
 * POST /api/auth/demo
 * Create or find a demo user and establish a session
 * 
 * SECURITY: Only works when DEMO_MODE=true
 */
export async function POST() {
    // Check if demo mode is enabled
    if (process.env.DEMO_MODE !== "true") {
        return NextResponse.json(
            { error: "Demo mode is not enabled" },
            { status: 403 }
        );
    }

    try {
        // Find or create demo user
        let user = await db.user.findUnique({
            where: { email: DEMO_USER_EMAIL },
        });

        if (!user) {
            user = await db.user.create({
                data: {
                    email: DEMO_USER_EMAIL,
                    name: "Demo User",
                    emailVerified: new Date(),
                    sports: {
                        create: [
                            { sport: "BASKETBALL", skillLevel: 7 },
                            { sport: "SOCCER", skillLevel: 6 },
                        ],
                    },
                },
            });
        }

        // Create a session token using Auth.js JWT encoding
        const token = await encode({
            token: {
                sub: user.id,
                email: user.email,
                name: user.name,
                picture: user.image,
            },
            secret: process.env.AUTH_SECRET!,
            salt: "authjs.session-token",
        });

        // Set the session cookie
        const cookieStore = await cookies();
        cookieStore.set("authjs.session-token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24, // 1 day
        });

        return NextResponse.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
        console.error("Demo auth error:", error);
        return NextResponse.json(
            { error: "Failed to create demo session" },
            { status: 500 }
        );
    }
}
