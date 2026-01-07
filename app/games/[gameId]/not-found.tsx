import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GameNotFound() {
    return (
        <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-4">
            <span className="text-6xl">🏀</span>
            <h1 className="mt-4 text-2xl font-bold">Game Not Found</h1>
            <p className="mt-2 text-muted-foreground">
                This game doesn&apos;t exist or has been removed.
            </p>
            <div className="mt-6 flex gap-4">
                <Button asChild>
                    <Link href="/dashboard">Browse Games</Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href="/games/new">Create a Game</Link>
                </Button>
            </div>
        </div>
    );
}
