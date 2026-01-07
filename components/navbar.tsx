import Link from "next/link";
import { auth, signIn, signOut } from "@/auth";
import { Button } from "@/components/ui/button";

export async function Navbar() {
    const session = await auth();

    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-6">
                    <Link href="/" className="flex items-center gap-2">
                        <span className="text-xl font-bold">🏀 PickupPal</span>
                    </Link>
                    <div className="hidden items-center gap-4 sm:flex">
                        <Link
                            href="/dashboard"
                            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                            Dashboard
                        </Link>
                        <Link
                            href="/games/new"
                            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                            Create Game
                        </Link>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {session?.user ? (
                        <>
                            <span className="hidden text-sm text-muted-foreground sm:inline">
                                {session.user.name || session.user.email}
                            </span>
                            <form
                                action={async () => {
                                    "use server";
                                    await signOut({ redirectTo: "/" });
                                }}
                            >
                                <Button variant="ghost" size="sm" type="submit">
                                    Sign Out
                                </Button>
                            </form>
                        </>
                    ) : (
                        <>
                            <form
                                action={async () => {
                                    "use server";
                                    await signIn("google", { redirectTo: "/dashboard" });
                                }}
                            >
                                <Button variant="ghost" size="sm" type="submit">
                                    Sign In
                                </Button>
                            </form>
                            <Button size="sm" asChild>
                                <Link href="/sign-in">Sign Up</Link>
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
