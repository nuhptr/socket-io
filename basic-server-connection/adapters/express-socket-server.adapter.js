/**
 * Creates Express middleware that attaches defensive HTTP security headers.
 * Use-case: Protects the standalone demo page against MIME sniffing, clickjacking, and unexpected resource embedding.
 *
 * @returns {import("express").RequestHandler} Express middleware handler.
 */
export function createSecurityHeadersMiddleware() {
   return (httpRequest, httpResponse, nextMiddleware) => {
      httpResponse.setHeader("X-Content-Type-Options", "nosniff")
      httpResponse.setHeader("X-Frame-Options", "DENY")
      httpResponse.setHeader("Referrer-Policy", "no-referrer")
      httpResponse.setHeader("Cross-Origin-Resource-Policy", "same-origin")
      httpResponse.setHeader(
         "Content-Security-Policy",
         "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:",
      )
      nextMiddleware()
   }
}

/**
 * Adapts a Socket.IO Server instance to the presenter's transportPort interface.
 * Use-case: Keeps the presenter independent of Socket.IO concrete classes.
 *
 * @param {import("socket.io").Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ onConnection: (connectionHandler: (clientSocket: { socketIdentifier: string }) => void) => void }} Transport port adapter.
 */
export function createSocketTransportAdapter(socketServer) {
   return {
      onConnection(connectionHandler) {
         socketServer.on("connection", (socketConnection) => {
            connectionHandler({
               socketIdentifier: socketConnection.id,
            })
         })
      },
   }
}

/**
 * Adapts standard console logging to the presenter's structured loggerPort interface.
 * Use-case: Isolates logging side effects behind a narrow port for clean testing.
 *
 * @returns {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void }} Logger port adapter.
 */
export function createConsoleLoggerAdapter() {
   return {
      logInformation(messageText, metadata = {}) {
         console.info(messageText, metadata)
      },
   }
}
