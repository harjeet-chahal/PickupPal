"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const SPORTS = [
    { value: "BASKETBALL", label: "🏀 Basketball" },
    { value: "SOCCER", label: "⚽ Soccer" },
    { value: "FOOTBALL", label: "🏈 Football" },
    { value: "VOLLEYBALL", label: "🏐 Volleyball" },
    { value: "TENNIS", label: "🎾 Tennis" },
    { value: "BASEBALL", label: "⚾ Baseball" },
    { value: "HOCKEY", label: "🏒 Hockey" },
    { value: "ULTIMATE_FRISBEE", label: "🥏 Ultimate Frisbee" },
    { value: "PICKLEBALL", label: "🏓 Pickleball" },
    { value: "OTHER", label: "🎯 Other" },
] as const;

const CreateGameSchema = z.object({
    title: z
        .string()
        .min(3, "Title must be at least 3 characters")
        .max(100, "Title must be at most 100 characters"),
    sport: z.string().min(1, "Please select a sport"),
    location: z.string().min(1, "Location is required"),
    date: z.string().min(1, "Date is required"),
    time: z.string().min(1, "Time is required"),
    maxPlayers: z.coerce.number().int().min(2, "At least 2 players required").max(100),
    description: z.string().max(1000).optional(),
});

type FormData = z.infer<typeof CreateGameSchema>;
type FormErrors = Partial<Record<keyof FormData, string>>;

export default function NewGamePage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});
    const [serverError, setServerError] = useState<string | null>(null);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setErrors({});
        setServerError(null);

        const formData = new FormData(e.currentTarget);
        const data = {
            title: formData.get("title") as string,
            sport: formData.get("sport") as string,
            location: formData.get("location") as string,
            date: formData.get("date") as string,
            time: formData.get("time") as string,
            maxPlayers: formData.get("maxPlayers") as string,
            description: formData.get("description") as string,
        };

        // Client-side validation
        const result = CreateGameSchema.safeParse(data);
        if (!result.success) {
            const fieldErrors: FormErrors = {};
            result.error.issues.forEach((issue) => {
                const field = issue.path[0] as keyof FormData;
                if (!fieldErrors[field]) {
                    fieldErrors[field] = issue.message;
                }
            });
            setErrors(fieldErrors);
            return;
        }

        // Combine date and time into ISO string
        const startTime = new Date(`${data.date}T${data.time}`);
        if (startTime <= new Date()) {
            setErrors({ date: "Start time must be in the future" });
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch("/api/games", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: data.title,
                    sport: data.sport,
                    location: data.location,
                    startTime: startTime.toISOString(),
                    maxPlayers: Number(data.maxPlayers),
                    description: data.description || undefined,
                }),
            });

            const json = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    router.push("/sign-in");
                    return;
                }
                setServerError(json.error || "Failed to create game");
                return;
            }

            // Success - redirect to the new game
            router.push(`/games/${json.game.id}`);
        } catch {
            setServerError("Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl">
                <div className="mb-8">
                    <Link
                        href="/dashboard"
                        className="text-sm text-muted-foreground hover:text-foreground"
                    >
                        ← Back to Dashboard
                    </Link>
                    <h1 className="mt-4 text-3xl font-bold">Create a Game</h1>
                    <p className="mt-1 text-muted-foreground">
                        Set up a new pickup game for others to join
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Game Details</CardTitle>
                        <CardDescription>
                            Fill in the details for your pickup game
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {serverError && (
                            <div className="mb-4 rounded-md bg-destructive/10 p-3 text-destructive">
                                {serverError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <label htmlFor="title" className="text-sm font-medium">
                                    Game Title *
                                </label>
                                <Input
                                    id="title"
                                    name="title"
                                    placeholder="e.g., Saturday Morning Basketball"
                                    className={errors.title ? "border-destructive" : ""}
                                />
                                {errors.title && (
                                    <p className="text-sm text-destructive">{errors.title}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="sport" className="text-sm font-medium">
                                    Sport *
                                </label>
                                <select
                                    id="sport"
                                    name="sport"
                                    className={`flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${errors.sport ? "border-destructive" : "border-input"
                                        }`}
                                >
                                    <option value="">Select a sport...</option>
                                    {SPORTS.map((sport) => (
                                        <option key={sport.value} value={sport.value}>
                                            {sport.label}
                                        </option>
                                    ))}
                                </select>
                                {errors.sport && (
                                    <p className="text-sm text-destructive">{errors.sport}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="location" className="text-sm font-medium">
                                    Location *
                                </label>
                                <Input
                                    id="location"
                                    name="location"
                                    placeholder="e.g., Central Park Court 3"
                                    className={errors.location ? "border-destructive" : ""}
                                />
                                {errors.location && (
                                    <p className="text-sm text-destructive">{errors.location}</p>
                                )}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label htmlFor="date" className="text-sm font-medium">
                                        Date *
                                    </label>
                                    <Input
                                        id="date"
                                        name="date"
                                        type="date"
                                        min={new Date().toISOString().split("T")[0]}
                                        className={errors.date ? "border-destructive" : ""}
                                    />
                                    {errors.date && (
                                        <p className="text-sm text-destructive">{errors.date}</p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="time" className="text-sm font-medium">
                                        Time *
                                    </label>
                                    <Input
                                        id="time"
                                        name="time"
                                        type="time"
                                        className={errors.time ? "border-destructive" : ""}
                                    />
                                    {errors.time && (
                                        <p className="text-sm text-destructive">{errors.time}</p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="maxPlayers" className="text-sm font-medium">
                                    Max Players *
                                </label>
                                <Input
                                    id="maxPlayers"
                                    name="maxPlayers"
                                    type="number"
                                    placeholder="e.g., 10"
                                    min={2}
                                    max={100}
                                    defaultValue={10}
                                    className={errors.maxPlayers ? "border-destructive" : ""}
                                />
                                {errors.maxPlayers && (
                                    <p className="text-sm text-destructive">{errors.maxPlayers}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="description" className="text-sm font-medium">
                                    Description (optional)
                                </label>
                                <textarea
                                    id="description"
                                    name="description"
                                    rows={3}
                                    placeholder="Any additional details about the game..."
                                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                />
                            </div>

                            <div className="flex gap-2 pt-4">
                                <Button type="submit" className="flex-1" disabled={isLoading}>
                                    {isLoading ? "Creating..." : "Create Game"}
                                </Button>
                                <Button type="button" variant="outline" asChild>
                                    <Link href="/dashboard">Cancel</Link>
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
