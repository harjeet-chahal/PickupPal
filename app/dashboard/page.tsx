import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/game-card";
import { db } from "@/lib/db";

export default async function Dashboard() {
    const session = await auth();

    if (!session?.user) {
        redirect("/sign-in");
    }

    // Fetch upcoming games
    const games = await db.game.findMany({
        where: {
            status: "PUBLISHED",
            startTime: { gte: new Date() },
        },
        orderBy: { startTime: "asc" },
        take: 20,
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
    });

    // Fetch user's participations
    const myParticipations = await db.participation.findMany({
        where: {
            userId: session.user.id,
            status: { in: ["CONFIRMED", "WAITLISTED"] },
        },
        include: {
            game: {
                select: {
                    id: true,
                    title: true,
                    startTime: true,
                    sport: true,
                },
            },
        },
    });

    // Fetch user's hosted games
    const myHostedGames = await db.game.count({
        where: {
            hostId: session.user.id,
            status: { in: ["PUBLISHED", "DRAFT"] },
        },
    });

    // Fetch platform-wide stats
    const [userCount, gameCount, participationCount, messageCount] = await Promise.all([
        db.user.count(),
        db.game.count(),
        db.participation.count({ where: { status: "CONFIRMED" } }),
        db.message.count(),
    ]);

    const platformStats = {
        users: userCount,
        games: gameCount,
        participations: participationCount,
        messages: messageCount,
    };

    return (
        <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Dashboard</h1>
                        <p className="mt-1 text-muted-foreground">
                            Welcome back, {session.user.name || session.user.email}!
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/games/new">+ Create Game</Link>
                    </Button>
                </div>

                {/* Stats Cards */}
                <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                My Games
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-bold">{myParticipations.length}</p>
                            <p className="text-sm text-muted-foreground">
                                Games joined or waitlisted
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Games Hosted
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-bold">{myHostedGames}</p>
                            <p className="text-sm text-muted-foreground">
                                Games you created
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Available Games
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-bold">{games.length}</p>
                            <p className="text-sm text-muted-foreground">
                                Upcoming games near you
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Platform Stats */}
                <div className="mb-8">
                    <h2 className="mb-4 text-sm font-medium text-muted-foreground">Platform Activity</h2>
                    <div className="grid gap-4 sm:grid-cols-4">
                        <div className="rounded-lg border bg-card p-3">
                            <p className="text-2xl font-bold">{platformStats.users}</p>
                            <p className="text-xs text-muted-foreground">Users</p>
                        </div>
                        <div className="rounded-lg border bg-card p-3">
                            <p className="text-2xl font-bold">{platformStats.games}</p>
                            <p className="text-xs text-muted-foreground">Total Games</p>
                        </div>
                        <div className="rounded-lg border bg-card p-3">
                            <p className="text-2xl font-bold">{platformStats.participations}</p>
                            <p className="text-xs text-muted-foreground">Participations</p>
                        </div>
                        <div className="rounded-lg border bg-card p-3">
                            <p className="text-2xl font-bold">{platformStats.messages}</p>
                            <p className="text-xs text-muted-foreground">Messages</p>
                        </div>
                    </div>
                </div>

                {/* Upcoming Games */}
                <div>
                    <h2 className="mb-4 text-xl font-semibold">Upcoming Games</h2>
                    {games.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <p className="text-4xl">🏀</p>
                                <p className="mt-2 text-lg font-medium">No games available</p>
                                <p className="text-muted-foreground">
                                    Be the first to create a game!
                                </p>
                                <Button asChild className="mt-4">
                                    <Link href="/games/new">Create a Game</Link>
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {games.map((game) => (
                                <GameCard
                                    key={game.id}
                                    game={{
                                        id: game.id,
                                        title: game.title,
                                        sport: game.sport,
                                        location: game.location,
                                        startTime: game.startTime,
                                        maxPlayers: game.maxPlayers,
                                        confirmedCount: game._count.participations,
                                        host: game.host,
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
