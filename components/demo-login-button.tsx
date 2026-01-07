"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function DemoLoginButton() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleDemoLogin() {
        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch("/api/auth/demo", {
                method: "POST",
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || "Demo login failed");
                return;
            }

            // Redirect to dashboard
            router.push("/dashboard");
            router.refresh();
        } catch {
            setError("Something went wrong");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="space-y-2">
            <Button
                type="button"
                variant="outline"
                className="w-full"
                size="lg"
                onClick={handleDemoLogin}
                disabled={isLoading}
            >
                {isLoading ? (
                    "Signing in..."
                ) : (
                    <>
                        <span className="mr-2">🎮</span>
                        Continue as Demo User
                    </>
                )}
            </Button>
            {error && (
                <p className="text-center text-sm text-destructive">{error}</p>
            )}
            <p className="text-center text-xs text-muted-foreground">
                Demo mode — no Google account required
            </p>
        </div>
    );
}
