"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

interface Message {
    id: string;
    content: string;
    createdAt: string;
    user: {
        id: string;
        name: string | null;
        image: string | null;
    };
}

interface ChatBoxProps {
    gameId: string;
    currentUserId: string | null;
}

// Escape HTML to prevent XSS
function escapeHtml(text: string): string {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

export function ChatBox({ gameId, currentUserId }: ChatBoxProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const lastMessageIdRef = useRef<string | null>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchMessages = useCallback(async () => {
        try {
            const response = await fetch(`/api/games/${gameId}/messages?limit=50`);
            if (response.ok) {
                const data = await response.json();
                setMessages(data.messages);

                // Auto-scroll if new messages arrived
                const lastId = data.messages[data.messages.length - 1]?.id;
                if (lastId && lastId !== lastMessageIdRef.current) {
                    lastMessageIdRef.current = lastId;
                    setTimeout(scrollToBottom, 100);
                }
            }
        } catch {
            // Silently fail on polling errors
        } finally {
            setIsLoading(false);
        }
    }, [gameId]);

    // Initial fetch and polling
    useEffect(() => {
        fetchMessages();

        const interval = setInterval(fetchMessages, 5000);
        return () => clearInterval(interval);
    }, [fetchMessages]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const content = newMessage.trim();
        if (!content || !currentUserId) return;

        setIsSending(true);
        setError(null);

        try {
            const response = await fetch(`/api/games/${gameId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || "Failed to send message");
                return;
            }

            // Add message optimistically
            setMessages((prev) => [...prev, data.message]);
            setNewMessage("");
            setTimeout(scrollToBottom, 100);
        } catch {
            setError("Failed to send message");
        } finally {
            setIsSending(false);
        }
    };

    const formatTime = (dateString: string) => {
        return new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
        }).format(new Date(dateString));
    };

    return (
        <Card className="flex h-[400px] flex-col">
            <CardHeader className="pb-2">
                <CardTitle className="text-base">Game Chat</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col overflow-hidden">
                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                    {isLoading ? (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                            Loading messages...
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                            No messages yet. Start the conversation!
                        </div>
                    ) : (
                        messages.map((message) => {
                            const isOwn = message.user.id === currentUserId;
                            return (
                                <div
                                    key={message.id}
                                    className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                                >
                                    <div
                                        className={`max-w-[80%] rounded-lg px-3 py-2 ${isOwn
                                                ? "bg-primary text-primary-foreground"
                                                : "bg-muted"
                                            }`}
                                    >
                                        {!isOwn && (
                                            <p className="text-xs font-medium opacity-70">
                                                {message.user.name || "Anonymous"}
                                            </p>
                                        )}
                                        <p
                                            className="break-words text-sm"
                                            dangerouslySetInnerHTML={{
                                                __html: escapeHtml(message.content),
                                            }}
                                        />
                                        <p className="mt-1 text-xs opacity-50">
                                            {formatTime(message.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Error Message */}
                {error && (
                    <p className="mt-2 text-xs text-destructive">{error}</p>
                )}

                {/* Input Area */}
                {currentUserId ? (
                    <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
                        <Input
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type a message..."
                            maxLength={500}
                            disabled={isSending}
                        />
                        <Button type="submit" disabled={isSending || !newMessage.trim()}>
                            {isSending ? "..." : "Send"}
                        </Button>
                    </form>
                ) : (
                    <p className="mt-3 text-center text-sm text-muted-foreground">
                        Sign in to join the conversation
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
