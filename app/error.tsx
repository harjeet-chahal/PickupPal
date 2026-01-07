"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        // Log error to console in development
        console.error("Application error:", error);
    }, [error]);

    return (
        <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-4">
            <h1 className="text-4xl font-bold text-destructive">Something went wrong</h1>
            <p className="mt-4 max-w-md text-center text-muted-foreground">
                We encountered an unexpected error. Please try again.
            </p>
            {error.digest && (
                <p className="mt-2 text-xs text-muted-foreground">
                    Error ID: {error.digest}
                </p>
            )}
            <div className="mt-6 flex gap-4">
                <Button onClick={reset}>Try Again</Button>
                <Button variant="outline" onClick={() => window.location.href = "/"}>
                    Go Home
                </Button>
            </div>
        </div>
    );
}
