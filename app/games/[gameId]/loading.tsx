import { Card, CardContent } from "@/components/ui/card";

export default function GameLoading() {
    return (
        <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl animate-pulse">
                <div className="h-4 w-32 rounded bg-muted" />

                <div className="mt-4 flex items-start gap-3">
                    <div className="h-12 w-12 rounded bg-muted" />
                    <div>
                        <div className="h-8 w-48 rounded bg-muted" />
                        <div className="mt-2 h-4 w-24 rounded bg-muted" />
                    </div>
                </div>

                <div className="mt-8 grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardContent className="pt-6 space-y-4">
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="flex gap-3">
                                    <div className="h-6 w-6 rounded bg-muted" />
                                    <div className="h-6 w-32 rounded bg-muted" />
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="h-20 w-full rounded bg-muted" />
                        </CardContent>
                    </Card>
                </div>

                <div className="mt-8 grid gap-6 md:grid-cols-2">
                    {[1, 2].map((i) => (
                        <Card key={i}>
                            <CardContent className="pt-6 space-y-3">
                                {[1, 2, 3].map((j) => (
                                    <div key={j} className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-full bg-muted" />
                                        <div className="h-4 w-24 rounded bg-muted" />
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}
