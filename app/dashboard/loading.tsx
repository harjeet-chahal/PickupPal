import { Card, CardContent } from "@/components/ui/card";

export default function DashboardLoading() {
    return (
        <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex animate-pulse items-center justify-between">
                    <div>
                        <div className="h-8 w-48 rounded bg-muted" />
                        <div className="mt-2 h-4 w-32 rounded bg-muted" />
                    </div>
                    <div className="h-9 w-32 rounded bg-muted" />
                </div>

                <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((i) => (
                        <Card key={i} className="animate-pulse">
                            <CardContent className="pt-6">
                                <div className="h-8 w-12 rounded bg-muted" />
                                <div className="mt-2 h-4 w-24 rounded bg-muted" />
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="mb-4 h-6 w-40 rounded bg-muted animate-pulse" />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <Card key={i} className="animate-pulse">
                            <CardContent className="pt-6 space-y-3">
                                <div className="h-6 w-32 rounded bg-muted" />
                                <div className="h-4 w-24 rounded bg-muted" />
                                <div className="h-4 w-40 rounded bg-muted" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}
