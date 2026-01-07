/**
 * Simple request logger for development
 * Logs API requests with timing information
 */

export function logRequest(
    method: string,
    path: string,
    status: number,
    durationMs: number
) {
    if (process.env.NODE_ENV !== "development") return;

    const statusColor =
        status >= 500 ? "\x1b[31m" : // red
            status >= 400 ? "\x1b[33m" : // yellow
                status >= 200 ? "\x1b[32m" : // green
                    "\x1b[0m"; // default

    const reset = "\x1b[0m";
    const dim = "\x1b[2m";

    console.log(
        `${dim}[API]${reset} ${method.padEnd(6)} ${path} ${statusColor}${status}${reset} ${dim}${durationMs}ms${reset}`
    );
}

/**
 * Wrap an API handler with request logging
 */
export function withLogging<T>(
    handler: (req: Request, ctx: T) => Promise<Response>
) {
    return async (req: Request, ctx: T): Promise<Response> => {
        const start = Date.now();
        const url = new URL(req.url);

        try {
            const response = await handler(req, ctx);
            logRequest(req.method, url.pathname, response.status, Date.now() - start);
            return response;
        } catch (error) {
            logRequest(req.method, url.pathname, 500, Date.now() - start);
            throw error;
        }
    };
}
