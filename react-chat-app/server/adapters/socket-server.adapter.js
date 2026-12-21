/**
 * Creates a structured logger port backed by console streams.
 *
 * Use-case: Provides the presenter with safe, metadata-scoped logging that avoids
 * dumping raw socket objects or sensitive environment state.
 *
 * @returns {{
 *   info: (logMessage: string, metadata?: Record<string, unknown>) => void,
 *   warn: (logMessage: string, metadata?: Record<string, unknown>) => void,
 * }} Logger port matching the presenter contract.
 */
export function createConsoleLoggerPort() {
   return {
      /**
       * Writes an informational log entry with optional structured metadata.
       *
       * Use-case: Records normal connection, message broadcast, and server lifecycle events.
       *
       * @param {string} logMessage - Human-readable event description.
       * @param {Record<string, unknown>} [metadata={}] - Safe scalar diagnostic fields.
       * @returns {void}
       */
      info(logMessage, metadata = {}) {
         console.info(logMessage, metadata)
      },

      /**
       * Writes a warning log entry with optional structured metadata.
       *
       * Use-case: Records rejected payloads or rate-limit violations without exposing raw payloads.
       *
       * @param {string} logMessage - Human-readable warning description.
       * @param {Record<string, unknown>} [metadata={}] - Safe scalar diagnostic fields.
       * @returns {void}
       */
      warn(logMessage, metadata = {}) {
         console.warn(logMessage, metadata)
      },
   }
}

/**
 * Creates a broadcast port wrapping the Socket.IO server instance.
 *
 * Use-case: Isolates the presenter from Socket.IO's concrete `Server` API by exposing
 * only a focused `broadcastMessage` operation.
 *
 * @param {import("socket.io").Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ broadcastMessage: (sanitizedMessage: string) => void }} Broadcast port adapter.
 */
export function createSocketBroadcastPort(socketServer) {
   return {
      /**
       * Emits a validated chat message to all connected Socket.IO clients.
       *
       * Use-case: Delivers sanitized chat text over `"message"` after presenter checks pass.
       *
       * @param {string} sanitizedMessage - Validated and trimmed chat message text.
       * @returns {void}
       */
      broadcastMessage(sanitizedMessage) {
         socketServer.emit("message", sanitizedMessage)
      },
   }
}

/**
 * Adapts a concrete Socket.IO client socket into a narrow presenter socket port.
 *
 * Use-case: Exposes only the socket identifier, event subscription hooks, and private
 * `"error_message"` emitter required by `ChatSocketPresenter`.
 *
 * @param {import("socket.io").Socket} connectedSocket - Connected Socket.IO client socket.
 * @returns {{
 *   identifier: string,
 *   onMessage: (messageHandler: (rawMessagePayload: unknown) => void) => void,
 *   onDisconnect: (disconnectHandler: () => void) => void,
 *   emitError: (errorPayload: { reason: string }) => void,
 * }} Client socket adapter port.
 */
export function createClientSocketPort(connectedSocket) {
   return {
      identifier: connectedSocket.id,
      onMessage: (messageHandler) => connectedSocket.on("message", messageHandler),
      onDisconnect: (disconnectHandler) => connectedSocket.on("disconnect", disconnectHandler),
      emitError: (errorPayload) => connectedSocket.emit("error_message", errorPayload),
   }
}
