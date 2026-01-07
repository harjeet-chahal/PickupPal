"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

interface TeamMember {
    id: string;
    isCaptain: boolean;
    user: {
        id: string;
        name: string | null;
        image: string | null;
    };
}

interface Team {
    id: string;
    name: string;
    color: string | null;
    members: TeamMember[];
}

interface TeamsDisplayProps {
    teams: Team[];
    gameId: string;
    isHost: boolean;
    confirmedCount: number;
}

export function TeamsDisplay({
    teams,
    gameId,
    isHost,
    confirmedCount,
}: TeamsDisplayProps) {
    const router = useRouter();
    const [isGenerating, setIsGenerating] = useState(false);
    const [isClearing, setIsClearing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleGenerate() {
        setIsGenerating(true);
        setError(null);

        try {
            const response = await fetch(`/api/games/${gameId}/teams`, {
                method: "POST",
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || "Failed to generate teams");
                return;
            }

            router.refresh();
        } catch {
            setError("Something went wrong");
        } finally {
            setIsGenerating(false);
        }
    }

    async function handleClear() {
        setIsClearing(true);
        setError(null);

        try {
            const response = await fetch(`/api/games/${gameId}/teams`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const data = await response.json();
                setError(data.error || "Failed to clear teams");
                return;
            }

            router.refresh();
        } catch {
            setError("Something went wrong");
        } finally {
            setIsClearing(false);
        }
    }

    const hasTeams = teams.length > 0;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Teams</h2>
                {isHost && (
                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            onClick={handleGenerate}
                            disabled={isGenerating || confirmedCount < 2}
                        >
                            {isGenerating ? "Generating..." : hasTeams ? "Regenerate" : "Generate Teams"}
                        </Button>
                        {hasTeams && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleClear}
                                disabled={isClearing}
                            >
                                {isClearing ? "Clearing..." : "Clear"}
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {error && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                </div>
            )}

            {!hasTeams ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-8">
                        <p className="text-4xl">⚔️</p>
                        <p className="mt-2 font-medium">No teams yet</p>
                        <p className="text-sm text-muted-foreground">
                            {isHost
                                ? confirmedCount < 2
                                    ? "Need at least 2 players to generate teams"
                                    : "Click Generate Teams to create balanced teams"
                                : "The host hasn't generated teams yet"}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {teams.map((team) => (
                        <Card key={team.id}>
                            <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-2">
                                    <span
                                        className="h-3 w-3 rounded-full"
                                        style={{ backgroundColor: team.color || "#888" }}
                                    />
                                    {team.name}
                                </CardTitle>
                                <CardDescription>
                                    {team.members.length} player{team.members.length !== 1 ? "s" : ""}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ul className="space-y-2">
                                    {team.members.map((member) => (
                                        <li key={member.id} className="flex items-center gap-3">
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium">
                                                {member.user.name?.charAt(0).toUpperCase() || "?"}
                                            </span>
                                            <span className="flex-1">
                                                {member.user.name || "Anonymous"}
                                            </span>
                                            {member.isCaptain && (
                                                <span className="rounded bg-yellow-500/10 px-1.5 py-0.5 text-xs text-yellow-600">
                                                    Captain
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
