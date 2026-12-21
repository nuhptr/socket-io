/**
 * Creates Express middleware that attaches strict HTTP security headers without inline script exceptions.
 * Use-case: Hardens static chat delivery against XSS, MIME sniffing, clickjacking, and untrusted assets.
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
         "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' ws: wss:",
      )
      nextMiddleware()
   }
}

/**
 * Adapts a Socket.IO Server instance to the ChatPresenter transportPort contract.
 * Use-case: Isolates real-time transport mechanics from presenter validation and broadcast rules.
 *
 * @param {import("socket.io").Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ onConnection: (connectionHandler: (clientSocket: { socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void, onEvent: (eventName: string, eventHandler: (payload?: unknown) => void) => void }) => void) => void, broadcastEvent: (eventName: string, payload: unknown) => void }} Transport port adapter.
 */
export function createSocketTransportAdapter(socketServer) {
   return {
      onConnection(connectionHandler) {
         socketServer.on("connection", (socketConnection) => {
            connectionHandler({
               socketIdentifier: socketConnection.id,
               emitEvent(eventName, payload) {
                  socketConnection.emit(eventName, payload)
               },
               onEvent(eventName, eventHandler) {
                  socketConnection.on(eventName, eventHandler)
               },
            })
         })
      },
      broadcastEvent(eventName, payload) {
         socketServer.emit(eventName, payload)
      },
   }
}

/**
 * Adapts standard console logging to the ChatPresenter loggerPort contract.
 * Use-case: Keeps informational and warning logs structured behind a mockable port.
 *
 * @returns {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void, logWarning: (messageText: string, metadata?: Record<string, unknown>) => void }} Logger port adapter.
 */
export function createConsoleLoggerAdapter() {
   return {
      logInformation(messageText, metadata = {}) {
         console.info(messageText, metadata)
      },
      logWarning(messageText, metadata = {}) {
         console.warn(messageText, metadata)
      },
   }
}
