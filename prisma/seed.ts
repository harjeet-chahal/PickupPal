import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding database...\n");

    // Clean existing data (in reverse order of dependencies)
    console.log("Cleaning existing data...");
    await prisma.message.deleteMany();
    await prisma.teamMember.deleteMany();
    await prisma.team.deleteMany();
    await prisma.participation.deleteMany();
    await prisma.game.deleteMany();
    await prisma.userSport.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();

    // Create demo users
    console.log("Creating users...");
    const alice = await prisma.user.create({
        data: {
            email: "alice@demo.local",
            name: "Alice Johnson",
            emailVerified: new Date(),
            sports: {
                create: [
                    { sport: "BASKETBALL", skillLevel: 8 },
                    { sport: "SOCCER", skillLevel: 6 },
                ],
            },
        },
    });

    const bob = await prisma.user.create({
        data: {
            email: "bob@demo.local",
            name: "Bob Smith",
            emailVerified: new Date(),
            sports: {
                create: [
                    { sport: "BASKETBALL", skillLevel: 7 },
                    { sport: "VOLLEYBALL", skillLevel: 9 },
                ],
            },
        },
    });

    const charlie = await prisma.user.create({
        data: {
            email: "charlie@demo.local",
            name: "Charlie Brown",
            emailVerified: new Date(),
            sports: {
                create: [
                    { sport: "BASKETBALL", skillLevel: 5 },
                    { sport: "SOCCER", skillLevel: 8 },
                    { sport: "TENNIS", skillLevel: 7 },
                ],
            },
        },
    });

    console.log(`Created users: ${alice.name}, ${bob.name}, ${charlie.name}`);

    // Create games in the next week
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const dayAfter = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const nextWeek = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);

    console.log("Creating games...");

    const game1 = await prisma.game.create({
        data: {
            title: "Saturday Morning Hoops",
            description: "Casual 5v5 basketball. All skill levels welcome! We usually play for about 2 hours.",
            sport: "BASKETBALL",
            location: "Central Park Basketball Courts",
            address: "East 72nd St, New York, NY 10021",
            startTime: tomorrow,
            minPlayers: 6,
            maxPlayers: 10,
            hostId: alice.id,
            status: "PUBLISHED",
        },
    });

    const game2 = await prisma.game.create({
        data: {
            title: "Beach Volleyball Afternoon",
            description: "Join us for some fun beach volleyball! Beginners welcome.",
            sport: "VOLLEYBALL",
            location: "Manhattan Beach",
            address: "Manhattan Beach, Brooklyn, NY",
            startTime: dayAfter,
            minPlayers: 4,
            maxPlayers: 8,
            hostId: bob.id,
            status: "PUBLISHED",
        },
    });

    const game3 = await prisma.game.create({
        data: {
            title: "Sunday Soccer Scrimmage",
            description: "Weekly soccer pickup game. We divide into teams on arrival.",
            sport: "SOCCER",
            location: "Randall's Island Field 5",
            address: "Randall's Island, NY 10035",
            startTime: nextWeek,
            minPlayers: 10,
            maxPlayers: 16,
            hostId: charlie.id,
            status: "PUBLISHED",
        },
    });

    console.log(`Created games: ${game1.title}, ${game2.title}, ${game3.title}`);

    // Create participations
    console.log("Creating participations...");

    // Game 1: Alice hosts, Bob and Charlie join
    await prisma.participation.createMany({
        data: [
            { gameId: game1.id, userId: bob.id, status: "CONFIRMED" },
            { gameId: game1.id, userId: charlie.id, status: "CONFIRMED" },
        ],
    });

    // Game 2: Bob hosts, Alice joins, Charlie waitlisted
    await prisma.participation.createMany({
        data: [
            { gameId: game2.id, userId: alice.id, status: "CONFIRMED" },
            { gameId: game2.id, userId: charlie.id, status: "WAITLISTED", waitlistRank: 1 },
        ],
    });

    // Game 3: Charlie hosts, Alice and Bob join
    await prisma.participation.createMany({
        data: [
            { gameId: game3.id, userId: alice.id, status: "CONFIRMED" },
            { gameId: game3.id, userId: bob.id, status: "CONFIRMED" },
        ],
    });

    console.log("Created participations for all games");

    // Create some chat messages
    console.log("Creating messages...");

    await prisma.message.createMany({
        data: [
            {
                gameId: game1.id,
                userId: bob.id,
                content: "Looking forward to this! Should I bring extra balls?",
                createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
            },
            {
                gameId: game1.id,
                userId: alice.id,
                content: "That would be great! I'll bring water for everyone.",
                createdAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
            },
            {
                gameId: game1.id,
                userId: charlie.id,
                content: "Can't wait! What time should we arrive to warm up?",
                createdAt: new Date(now.getTime() - 30 * 60 * 1000),
            },
            {
                gameId: game2.id,
                userId: alice.id,
                content: "First time playing beach volleyball, any tips?",
                createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
            },
            {
                gameId: game2.id,
                userId: bob.id,
                content: "Just have fun! The sand makes it more forgiving 😊",
                createdAt: new Date(now.getTime() - 2.5 * 60 * 60 * 1000),
            },
        ],
    });

    console.log("Created sample messages");

    // Summary
    console.log("\n✅ Seed completed successfully!\n");
    console.log("Demo accounts created:");
    console.log("  - alice@demo.local");
    console.log("  - bob@demo.local");
    console.log("  - charlie@demo.local");
    console.log("\n⚠️  Note: Demo users don't have OAuth accounts.");
    console.log("   To test the full flow, sign in with Google and the");
    console.log("   new user will be created automatically.\n");
}

main()
    .catch((e) => {
        console.error("Seed failed:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
