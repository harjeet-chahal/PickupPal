import Link from "next/link";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

interface GameCardProps {
    game: {
        id: string;
        title: string;
        sport: string;
        location: string;
        startTime: Date;
        maxPlayers: number;
        confirmedCount: number;
        host: {
            id: string;
            name: string | null;
            image: string | null;
        };
    };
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

export function GameCard({ game }: GameCardProps) {
    const spotsRemaining = game.maxPlayers - game.confirmedCount;
    const isFull = spotsRemaining <= 0;
    const formattedDate = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(new Date(game.startTime));

    return (
        <Link href={`/games/${game.id}`}>
            <Card className="transition-all hover:border-primary/50 hover:shadow-md">
                <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                            <span className="text-2xl">
                                {sportEmoji[game.sport] || "🎯"}
                            </span>
                            <div>
                                <CardTitle className="line-clamp-1 text-base">
                                    {game.title}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    {game.sport.replace("_", " ")}
                                </CardDescription>
                            </div>
                        </div>
                        <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${isFull
                                    ? "bg-destructive/10 text-destructive"
                                    : spotsRemaining <= 2
                                        ? "bg-yellow-500/10 text-yellow-600"
                                        : "bg-emerald-500/10 text-emerald-600"
                                }`}
                        >
                            {isFull ? "Full" : `${spotsRemaining} spots`}
                        </span>
                    </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <span>📅</span>
                        <span>{formattedDate}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <span>📍</span>
                        <span className="line-clamp-1">{game.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <span>👥</span>
                        <span>
                            {game.confirmedCount}/{game.maxPlayers} players
                        </span>
                    </div>
                    <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                        <span>Hosted by {game.host.name || "Anonymous"}</span>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}
