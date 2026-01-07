import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { JoinLeaveButton } from "@/components/join-leave-button";
import { TeamsDisplay } from "@/components/teams-display";
import { ChatBox } from "@/components/chat-box";

interface PageProps {
    params: Promise<{ gameId: string }>;
}

const sportEmoji: Record<string, string> = {
    BASKETBALL: "🏀",
    SOCCER: "⚽",
    FOOTBALL: "🏈",
    VOLLEYBALL: "🏐",
    TENNIS: "🎾",
    BASEBALL: "⚾",
    HOCKEY: "🏒",
    ULTIMATE_FRISBEE: "🥏",
    PICKLEBALL: "🏓",
    OTHER: "🎯",
};

export default async function GameDetailsPage({ params }: PageProps) {
    const { gameId } = await params;
    const session = await auth();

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
                orderBy: [{ status: "asc" }, { waitlistRank: "asc" }, { createdAt: "asc" }],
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
        },
    });

    if (!game) {
        notFound();
    }

    const confirmed = game.participations.filter((p) => p.status === "CONFIRMED");
    const waitlisted = game.participations.filter((p) => p.status === "WAITLISTED");
    const spotsRemaining = Math.max(0, game.maxPlayers - confirmed.length);
    const isFull = spotsRemaining === 0;

    const isHost = session?.user?.id === game.hostId;
    const userParticipation = session?.user
        ? game.participations.find((p) => p.userId === session.user.id) ?? null
        : null;

    const formattedDate = new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
    }).format(new Date(game.startTime));

    const formattedTime = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
    }).format(new Date(game.startTime));

    return (
        <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">
                <Link
                    href="/dashboard"
                    className="text-sm text-muted-foreground hover:text-foreground"
                >
                    ← Back to Dashboard
                </Link>

                {/* Header */}
                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <span className="text-4xl">
                                {sportEmoji[game.sport] || "🎯"}
                            </span>
                            <div>
                                <h1 className="text-3xl font-bold">{game.title}</h1>
                                <p className="text-muted-foreground">
                                    {game.sport.replace("_", " ")}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {isHost && (
                            <Button variant="outline" asChild>
                                <Link href={`/games/${game.id}/edit`}>Edit Game</Link>
                            </Button>
                        )}
                        {session?.user && !isHost && (
                            <JoinLeaveButton
                                gameId={game.id}
                                participation={userParticipation}
                                isFull={isFull}
                            />
                        )}
                        {!session?.user && (
                            <Button asChild>
                                <Link href="/sign-in">Sign in to Join</Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Status Badge */}
                {game.status !== "PUBLISHED" && (
                    <div className="mt-4 rounded-md bg-yellow-500/10 p-3 text-yellow-600">
                        This game is {game.status.toLowerCase()}.
                    </div>
                )}

                {/* Game Info */}
                <div className="mt-8 grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-3">
                                <span className="text-lg">📅</span>
                                <div>
                                    <p className="font-medium">{formattedDate}</p>
                                    <p className="text-sm text-muted-foreground">{formattedTime}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="text-lg">📍</span>
                                <div>
                                    <p className="font-medium">{game.location}</p>
                                    {game.address && (
                                        <p className="text-sm text-muted-foreground">{game.address}</p>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="text-lg">👥</span>
                                <div>
                                    <p className="font-medium">
                                        {confirmed.length}/{game.maxPlayers} players
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {isFull
                                            ? `${waitlisted.length} on waitlist`
                                            : `${spotsRemaining} spots remaining`}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="text-lg">🎯</span>
                                <div>
                                    <p className="font-medium">Hosted by</p>
                                    <p className="text-sm text-muted-foreground">
                                        {game.host.name || game.host.email}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {game.description && (
                        <Card>
                            <CardHeader>
                                <CardTitle>About</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="whitespace-pre-wrap text-muted-foreground">
                                    {game.description}
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Roster */}
                <div className="mt-8 grid gap-6 md:grid-cols-2">
                    {/* Confirmed Players */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <span>Confirmed</span>
                                <span className="text-sm font-normal text-muted-foreground">
                                    {confirmed.length}/{game.maxPlayers}
                                </span>
                            </CardTitle>
                            <CardDescription>Players ready to play</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {confirmed.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No confirmed players yet
                                </p>
                            ) : (
                                <ul className="space-y-2">
                                    {confirmed.map((p, i) => (
                                        <li key={p.id} className="flex items-center gap-3">
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium">
                                                {i + 1}
                                            </span>
                                            <span className="font-medium">
                                                {p.user.name || "Anonymous"}
                                            </span>
                                            {p.userId === game.hostId && (
                                                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                                                    Host
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>

                    {/* Waitlist */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <span>Waitlist</span>
                                <span className="text-sm font-normal text-muted-foreground">
                                    {waitlisted.length}
                                </span>
                            </CardTitle>
                            <CardDescription>
                                Will be promoted when spots open
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {waitlisted.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No one on waitlist
                                </p>
                            ) : (
                                <ul className="space-y-2">
                                    {waitlisted.map((p) => (
                                        <li key={p.id} className="flex items-center gap-3">
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium">
                                                #{p.waitlistRank}
                                            </span>
                                            <span>{p.user.name || "Anonymous"}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Teams Section */}
                <div className="mt-8">
                    <TeamsDisplay
                        teams={game.teams}
                        gameId={game.id}
                        isHost={isHost}
                        confirmedCount={confirmed.length}
                    />
                </div>

                {/* Chat Section */}
                <div className="mt-8">
                    <ChatBox
                        gameId={game.id}
                        currentUserId={session?.user?.id ?? null}
                    />
                </div>
            </div>
        </div>
    );
}
