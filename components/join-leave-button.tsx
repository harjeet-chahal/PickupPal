"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface JoinLeaveButtonProps {
    gameId: string;
    participation: {
        id: string;
        status: string;
        waitlistRank: number | null;
    } | null;
    isFull: boolean;
}

export function JoinLeaveButton({
    gameId,
    participation,
    isFull,
}: JoinLeaveButtonProps) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isJoined =
        participation?.status === "CONFIRMED" ||
        participation?.status === "WAITLISTED";

    async function handleAction() {
        setIsLoading(true);
        setError(null);

        const endpoint = isJoined
            ? `/api/games/${gameId}/leave`
            : `/api/games/${gameId}/join`;

        try {
            const response = await fetch(endpoint, {
                method: "POST",
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    router.push("/sign-in");
                    return;
                }
                setError(data.error || "Something went wrong");
                return;
            }

            // Refresh the page to show updated state
            router.refresh();
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }

    if (isJoined) {
        return (
            <div className="flex flex-col items-end gap-1">
                <Button
                    variant="outline"
                    onClick={handleAction}
                    disabled={isLoading}
                    className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                >
                    {isLoading ? "Leaving..." : "Leave Game"}
                </Button>
                {participation?.status === "WAITLISTED" && (
                    <span className="text-xs text-muted-foreground">
                        Waitlist position #{participation.waitlistRank}
                    </span>
                )}
                {participation?.status === "CONFIRMED" && (
                    <span className="text-xs text-emerald-600">✓ Confirmed</span>
                )}
                {error && <span className="text-xs text-destructive">{error}</span>}
            </div>
        );
    }

    return (
        <div className="flex flex-col items-end gap-1">
            <Button onClick={handleAction} disabled={isLoading}>
                {isLoading ? "Joining..." : isFull ? "Join Waitlist" : "Join Game"}
            </Button>
            {isFull && (
                <span className="text-xs text-muted-foreground">
                    Game is full, you&apos;ll be added to waitlist
                </span>
            )}
            {error && <span className="text-xs text-destructive">{error}</span>}
        </div>
    );
}
