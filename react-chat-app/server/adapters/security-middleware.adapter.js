/**
 * Applies defensive HTTP security headers to all Express responses.
 *
 * Use-case: Hardens HTTP responses against MIME-type sniffing, clickjacking,
 * referrer leakage, and cross-origin resource embedding.
 *
 * @param {import("express").Request} httpRequest - Incoming Express HTTP request.
 * @param {import("express").Response} httpResponse - Outgoing Express HTTP response.
 * @param {import("express").NextFunction} nextMiddleware - Callback to invoke the next middleware.
 * @returns {void}
 */
export function applySecurityHeadersMiddleware(httpRequest, httpResponse, nextMiddleware) {
   httpResponse.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
   httpResponse.setHeader("X-Content-Type-Options", "nosniff")
   httpResponse.setHeader("X-Frame-Options", "DENY")
   httpResponse.setHeader("Referrer-Policy", "no-referrer")
   httpResponse.setHeader("Cross-Origin-Resource-Policy", "same-origin")
   nextMiddleware()
}

/**
 * Handles health-check HTTP requests with minimal service status metadata.
 *
 * Use-case: Allows load balancers and local smoke checks to verify server availability
 * without exposing internal configuration or runtime details.
 *
 * @param {import("express").Request} httpRequest - Incoming Express HTTP request.
 * @param {import("express").Response} httpResponse - Outgoing Express HTTP response.
 * @returns {void}
 */
export function handleHealthCheckRequest(httpRequest, httpResponse) {
   httpResponse.status(200).json({ status: "ok" })
}
