"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GameError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Game page error:", error);
    }, [error]);

    return (
        <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-4">
            <span className="text-6xl">😕</span>
            <h1 className="mt-4 text-2xl font-bold">Failed to Load Game</h1>
            <p className="mt-2 max-w-md text-center text-muted-foreground">
                We couldn&apos;t load this game. It might be a temporary issue.
            </p>
            <div className="mt-6 flex gap-4">
                <Button onClick={reset}>Try Again</Button>
                <Button variant="outline" asChild>
                    <Link href="/dashboard">Back to Dashboard</Link>
                </Button>
            </div>
        </div>
    );
}
