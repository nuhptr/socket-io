/**
 * Derives an explicit WebSocket origin string from a validated HTTP or HTTPS client origin.
 * Use-case: Scopes Content-Security-Policy connect-src to the configured endpoint without wildcard ws:/wss:.
 *
 * @param {string} allowedClientOrigin - Validated HTTP or HTTPS origin.
 * @returns {string} Explicit ws: or wss: origin.
 */
function deriveWebsocketOrigin(allowedClientOrigin) {
   const parsedOrigin = new URL(allowedClientOrigin)
   const websocketProtocol = parsedOrigin.protocol === "https:" ? "wss:" : "ws:"
   return `${websocketProtocol}//${parsedOrigin.host}`
}

/**
 * Creates Express middleware that attaches strict HTTP security headers without inline allowances.
 * Use-case: Hardens HTTP responses against XSS, MIME sniffing, clickjacking, and untrusted connections.
 *
 * @param {string} allowedClientOrigin - Validated client origin used to scope WebSocket connect-src.
 * @returns {import("express").RequestHandler} Express middleware handler.
 */
export function createSecurityHeadersMiddleware(allowedClientOrigin) {
   const websocketOrigin = deriveWebsocketOrigin(allowedClientOrigin)

   return (httpRequest, httpResponse, nextMiddleware) => {
      httpResponse.setHeader("X-Content-Type-Options", "nosniff")
      httpResponse.setHeader("X-Frame-Options", "DENY")
      httpResponse.setHeader("Referrer-Policy", "no-referrer")
      httpResponse.setHeader("Cross-Origin-Resource-Policy", "same-origin")
      httpResponse.setHeader(
         "Content-Security-Policy",
         `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' ${websocketOrigin}`,
      )
      nextMiddleware()
   }
}

/**
 * Adapts a Socket.IO Server instance to the presenter's transportPort contract.
 * Use-case: Shields lifecycle presenter logic from concrete Socket.IO API details.
 *
 * @param {import("socket.io").Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ onConnection: (connectionHandler: (clientSocket: { socketIdentifier: string, onEvent: (eventName: string, eventHandler: (reason?: string) => void) => void }) => void) => void }} Transport port adapter.
 */
export function createSocketTransportAdapter(socketServer) {
   return {
      onConnection(connectionHandler) {
         socketServer.on("connection", (socketConnection) => {
            connectionHandler({
               socketIdentifier: socketConnection.id,
               onEvent(eventName, eventHandler) {
                  socketConnection.on(eventName, eventHandler)
               },
            })
         })
      },
   }
}

/**
 * Adapts standard console logging to the presenter's loggerPort contract.
 * Use-case: Keeps logging calls consistent and mockable across modules.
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
