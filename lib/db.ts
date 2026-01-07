import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Create a connection pool for PostgreSQL
const connectionString = process.env.DATABASE_URL;

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
    pool: Pool | undefined;
};

function createPrismaClient() {
    // In production or when we have a database URL, use the pg adapter
    if (connectionString) {
        const pool = globalForPrisma.pool ?? new Pool({ connectionString });
        if (process.env.NODE_ENV !== "production") {
            globalForPrisma.pool = pool;
        }
        const adapter = new PrismaPg(pool);
        return new PrismaClient({ adapter });
    }

    // Fallback for development without a database (schema-only work)
    return new PrismaClient();
}

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = db;
}
