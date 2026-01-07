import { auth } from "@/auth";
import { db } from "@/lib/db";

/**
 * Get the current authenticated session
 * Returns null if not authenticated
 */
export async function getSession() {
    return await auth();
}

/**
 * Get the current authenticated user with full database record
 * Returns null if not authenticated
 */
export async function getCurrentUser() {
    const session = await auth();

    if (!session?.user?.id) {
        return null;
    }

    const user = await db.user.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            email: true,
            name: true,
            image: true,
            emailVerified: true,
            createdAt: true,
            updatedAt: true,
        },
    });

    return user;
}

/**
 * Get the current user ID from session
 * Returns null if not authenticated
 */
export async function getCurrentUserId() {
    const session = await auth();
    return session?.user?.id ?? null;
}
